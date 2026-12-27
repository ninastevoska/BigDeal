const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { execSync } = require('node:child_process');

// Uporabimo Supabase knjižnico, ki je že nameščena v mobile.
const mobileRequire = createRequire(
    path.join(__dirname, '../mobile/package.json')
);

const { createClient } = mobileRequire('@supabase/supabase-js');

const SUPABASE_URL = 'http://127.0.0.1:54321';
const BUCKET = 'offer-images';

const IMAGES_DIR = path.join(
    __dirname,
    '../supabase/seed-assets/offers'
);

// Samodejno pridobimo ključ lokalnega razvojnega okolja.
function getLocalSecretKey() {
    const rootDir = path.join(__dirname, '..');

    const output = execSync(
        'npm --silent run supabase:status -- -o json',
        {
            cwd: rootDir,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }
    );

    const status = JSON.parse(output);

    if (status.API_URL !== SUPABASE_URL) {
        throw new Error('Uvoz je dovoljen samo v lokalni Supabase.');
    }

    const key = status.SECRET_KEY || status.SERVICE_ROLE_KEY;

    if (!key) {
        throw new Error('Manjka lokalni Supabase ključ.');
    }

    return key;
}

let secretKey;

try {
    secretKey = getLocalSecretKey();
} catch {
    console.error(
        'Lokalni Supabase ni dostopen. Preveri, ali je zagnan.'
    );

    process.exit(1);
}

// Skripta uporablja izključno lokalni Supabase.
const supabase = createClient(SUPABASE_URL, secretKey, {
    auth: {
        persistSession: false,
        autoRefreshToken: false,
    },
});

// Združimo fotografije glede na ID ponudbe.
function groupImages() {
    const groups = new Map();

    const files = fs.readdirSync(IMAGES_DIR).sort();

    for (const file of files) {
        const match = file.match(
            /^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})-([1-5])\.jpg$/
        );

        if (!match) continue;

        const offerId = match[1];
        const sortOrder = Number(match[2]);

        if (!groups.has(offerId)) {
            groups.set(offerId, []);
        }

        groups.get(offerId).push({
            file,
            sortOrder,
        });
    }

    for (const images of groups.values()) {
        images.sort((a, b) => a.sortOrder - b.sortOrder);

        // Preverimo, da so fotografije oštevilčene od 1 naprej.
        if (images.some((image, index) => image.sortOrder !== index + 1)) {
            throw new Error('Nepravilen vrstni red fotografij.');
        }
    }

    return groups;
}

// Naložimo eno fotografijo v Supabase Storage.
async function uploadImage(storagePath, fileName) {
    const file = fs.readFileSync(
        path.join(IMAGES_DIR, fileName)
    );

    const { error } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, file, {
            contentType: 'image/jpeg',
            upsert: true,
        });

    if (error) throw error;
}

// Uvoz fotografij posamezne demonstracijske ponudbe.
async function seedOfferImages(offerId, images) {
    const { data: offer, error } = await supabase
        .from('offers')
        .select(`
      id,
      title,
      image_path,
      location:business_locations(business_id),
      offer_images(image_path, sort_order)
    `)
        .eq('id', offerId)
        .maybeSingle();

    if (error) throw error;

    if (!offer || !offer.location) {
        console.log(`Preskočeno: ponudba ${offerId} ne obstaja.`);
        return 0;
    }

    const originalDemoPath = `demo/offers/${offerId}.jpg`;

    // Ne spreminjamo ponudb, katerih fotografije so že urejene.
    if (offer.image_path !== originalDemoPath) {
        console.log(`Preskočeno: ${offer.title}`);
        return 0;
    }

    const businessId = offer.location.business_id;

    const preparedImages = images.map(image => ({
        ...image,
        storagePath: `${businessId}/${offerId}/${image.file}`,
    }));

    // Ne prepišemo morebitnih ročno dodanih fotografij.
    const existingImages = offer.offer_images ?? [];

    const hasCustomImages = existingImages.some(existing =>
        !preparedImages.some(image =>
            image.storagePath === existing.image_path &&
            image.sortOrder === existing.sort_order
        )
    );

    if (hasCustomImages) {
        console.log(`Preskočeno: ${offer.title} ima lastne fotografije.`);
        return 0;
    }

    // 1. Naložimo vse datoteke v Storage.
    for (const image of preparedImages) {
        await uploadImage(image.storagePath, image.file);
    }

    // 2. Dodatne fotografije shranimo v offer_images.
    const additionalImages = preparedImages
        .filter(image => image.sortOrder > 1)
        .map(image => ({
            offer_id: offerId,
            image_path: image.storagePath,
            sort_order: image.sortOrder,
        }));

    if (additionalImages.length > 0) {
        const { error: additionalError } = await supabase
            .from('offer_images')
            .upsert(additionalImages, {
                onConflict: 'offer_id,sort_order',
            });

        if (additionalError) throw additionalError;
    }

    // 3. Naslovno fotografijo povežemo s ponudbo.
    const { error: coverError } = await supabase
        .from('offers')
        .update({
            image_path: preparedImages[0].storagePath,
        })
        .eq('id', offerId);

    if (coverError) throw coverError;

    console.log(
        `${offer.title}: ${images.length} fotografij`
    );

    return images.length;
}

async function main() {
    const groups = groupImages();

    let imported = 0;

    console.log(`Najdenih ponudb: ${groups.size}\n`);

    for (const [offerId, images] of groups) {
        imported += await seedOfferImages(offerId, images);
    }

    console.log(`\nUvoz končan. Fotografij: ${imported}.`);
}

main().catch(error => {
    console.error('Napaka pri uvozu:', error.message);
    process.exitCode = 1;
});
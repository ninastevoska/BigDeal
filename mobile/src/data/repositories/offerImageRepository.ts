import * as Crypto from 'expo-crypto';

import { supabase } from '@/data/supabase/client';
import { validateImageUpload } from '@/shared/utils/imageUpload';

import type { ImageUpload } from '@/shared/utils/imageUpload';

export type { ImageUpload } from '@/shared/utils/imageUpload';

export const MAX_OFFER_IMAGES = 5;
export const MAX_OFFER_IMAGE_SIZE = 5 * 1024 * 1024;

const BUCKET = 'offer-images';
const SIGNED_URL_DURATION = 60 * 60;

export type OfferImage = {
    path: string;
    url: string | null;
    sortOrder: number;
};

// Pridobi naslovno in dodatne fotografije iz baze.
async function readOfferImages(
    offerId: string
): Promise<OfferImage[] | null> {
    const { data: offer, error } = await supabase
        .from('offers')
        .select(`
      image_path,
      offer_images (
        image_path,
        sort_order
      )
    `)
        .eq('id', offerId)
        .maybeSingle();

    if (error) throw error;
    if (!offer) return null;

    const images: OfferImage[] = [];

    // Naslovna fotografija je vedno na prvem mestu.
    if (offer.image_path) {
        images.push({
            path: offer.image_path,
            url: null,
            sortOrder: 1,
        });
    }

    const additionalImages = (offer.offer_images ?? [])
        .map(image => ({
            path: image.image_path,
            url: null,
            sortOrder: image.sort_order,
        }));

    images.push(...additionalImages);

    return images.sort(
        (a, b) => a.sortOrder - b.sortOrder
    );
}

// Pridobi podpisane URL-je za že znane poti fotografij.
export async function getSignedOfferImageUrls(
    paths: string[]
): Promise<Map<string, string>> {
    const uniquePaths = [...new Set(paths)];
    const urls = new Map<string, string>();

    if (uniquePaths.length === 0) {
        return urls;
    }

    const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(
            uniquePaths,
            SIGNED_URL_DURATION
        );

    if (error || !data) {
        return urls;
    }

    data.forEach((image, index) => {
        const path = image.path ?? uniquePaths[index];

        if (path && image.signedUrl) {
            urls.set(path, image.signedUrl);
        }
    });

    return urls;
}

export const offerImageRepository = {
    // Pridobi fotografije s podpisanimi URL-ji.
    // Pridobi fotografije s podpisanimi URL-ji.
    async getImages(
        offerId: string
    ): Promise<OfferImage[]> {
        const images = await readOfferImages(offerId);

        if (!images || images.length === 0) {
            return [];
        }

        const urls = await getSignedOfferImageUrls(
            images.map(image => image.path)
        );

        return images.map(image => ({
            ...image,
            url: urls.get(image.path) ?? null,
        }));
    },

    // Pridobi samo poti brez podpisovanja URL-jev.
    async getImagePaths(
        offerId: string
    ): Promise<string[] | null> {
        const images = await readOfferImages(offerId);

        if (images === null) {
            return null;
        }

        return images.map(image => image.path);
    },

    // Naloži novo fotografijo in vrne njeno pot.
    async uploadImage(
        businessId: string,
        offerId: string,
        image: ImageUpload
    ): Promise<string> {
        const extension = validateImageUpload(
            image,
            MAX_OFFER_IMAGE_SIZE
        );

        const fileName =
            `${Crypto.randomUUID()}.${extension}`;

        const path =
            `${businessId}/${offerId}/${fileName}`;

        const { error } = await supabase.storage
            .from(BUCKET)
            .upload(path, image.data, {
                contentType: image.mimeType,
                upsert: false,
            });

        if (error) throw error;

        return path;
    },

    // Fizično odstrani datoteke iz Storage.
    async removeImages(paths: string[]): Promise<void> {
        if (paths.length === 0) return;

        const { error } = await supabase.storage
            .from(BUCKET)
            .remove(paths);

        if (error) throw error;
    },

    // Shrani končni seznam in vrstni red fotografij.
    async setImages(
        offerId: string,
        imagePaths: string[]
    ): Promise<void> {
        if (imagePaths.length > MAX_OFFER_IMAGES) {
            throw new Error('TOO_MANY_IMAGES');
        }

        if (
            new Set(imagePaths).size !== imagePaths.length
        ) {
            throw new Error('DUPLICATE_IMAGES');
        }

        const { error } = await supabase.rpc(
            'set_offer_images',
            {
                p_offer_id: offerId,
                p_image_paths: imagePaths,
            }
        );

        if (error) throw error;
    },
};
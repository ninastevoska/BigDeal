// Celovit test prek pravega Supabase API-ja (PostgREST + Auth):
// gost -> lastnik objavi ponudbo -> dva kupca hkrati rezervirata zadnji kos
// -> zaposleni skenira QR-kodo in potrdi prevzem.
//
// Zahteva zagnan lokalni Supabase z demo podatki (npx supabase db reset)
// in mobile/.env.local. Zagon: npm run test:api
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');

const DEMO_PASSWORD = 'BigDeal123!';
const BAKERY_NAME_PREFIX = 'Pekarna Zlato Zrno';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function createApiClient() {
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

async function signIn(email) {
  const client = createApiClient();
  const { error } = await client.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
  assert.ok(!error, `Prijava ${email} ni uspela: ${error?.message}`);
  return client;
}

function pass(message) {
  console.log(`PASS: ${message}`);
}

async function main() {
  assert.ok(url, 'EXPO_PUBLIC_SUPABASE_URL manjka.');
  assert.ok(key, 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY manjka.');

  // 1. Gost
  const guest = createApiClient();

  const { data: publicOffers, error: searchError } = await guest.rpc('search_offers', {
    p_limit: 200,
  });
  assert.ok(!searchError, searchError?.message);
  assert.ok(publicOffers.length > 0, 'Gost ne vidi nobene ponudbe.');
  pass(`gost vidi ${publicOffers.length} ponudb prek search_offers`);

  const { error: guestReserveError } = await guest.rpc('create_reservation', {
    p_offer_id: publicOffers[0].offer_id,
    p_pickup_slot_id: randomUUID(),
    p_quantity: 1,
    p_idempotency_key: randomUUID(),
  });
  assert.ok(guestReserveError, 'Gost ne sme ustvariti rezervacije.');
  pass('gost ne more rezervirati');

  // 2. Lastnik objavi rezervacijsko ponudbo z enim kosom
  const owner = await signIn('ponudnik@bigdeal.test');
  pass('demo lastnik se prijavi');

  const { data: businesses, error: businessesError } = await owner.rpc('get_my_businesses');
  assert.ok(!businessesError, businessesError?.message);
  const bakery = businesses.find((business) => business.business_name.startsWith(BAKERY_NAME_PREFIX));
  assert.ok(bakery, 'Lastnik ni član Pekarne Zlato Zrno.');
  assert.equal(bakery.role, 'OWNER');

  const { data: categories, error: categoriesError } = await owner
    .from('categories')
    .select('id')
    .eq('slug', 'food-and-drinks')
    .single();
  assert.ok(!categoriesError, categoriesError?.message);

  const now = Date.now();
  const title = `API test ${new Date(now).toISOString()}`;

  const { data: offerId, error: createError } = await owner.rpc('create_offer', {
    p_business_location_id: bakery.location_id,
    p_category_id: categories.id,
    p_type: 'RESERVABLE',
    p_title: title,
    p_description: 'Samodejni test API-ja.',
    p_image_path: `${bakery.business_id}/api-test.jpg`,
    p_original_price: 10,
    p_discounted_price: 5,
    p_valid_from: new Date(now - 60_000).toISOString(),
    p_valid_until: new Date(now + 86_400_000).toISOString(),
    p_total_quantity: 1,
  });
  assert.ok(!createError, createError?.message);

  const { data: slotId, error: slotError } = await owner.rpc('add_pickup_slot', {
    p_offer_id: offerId,
    p_starts_at: new Date(now + 3_600_000).toISOString(),
    p_ends_at: new Date(now + 7_200_000).toISOString(),
  });
  assert.ok(!slotError, slotError?.message);

  const { error: publishError } = await owner.rpc('set_offer_status', {
    p_offer_id: offerId,
    p_status: 'ACTIVE',
  });
  assert.ok(!publishError, publishError?.message);
  pass('lastnik ustvari, dopolni in objavi ponudbo');

  try {
    const { data: found } = await guest.rpc('search_offers', { p_search: title });
    assert.equal(found.length, 1, 'Objavljena ponudba ni vidna v iskanju.');
    pass('objavljena ponudba je javno vidna');

    // 3. Dva kupca hkrati rezervirata zadnji kos
    const [buyerA, buyerB] = await Promise.all([
      signIn('kupec@bigdeal.test'),
      signIn('admin@bigdeal.test'),
    ]);

    const reserve = (client) =>
      client.rpc('create_reservation', {
        p_offer_id: offerId,
        p_pickup_slot_id: slotId,
        p_quantity: 1,
        p_idempotency_key: randomUUID(),
      });

    const results = await Promise.all([reserve(buyerA), reserve(buyerB)]);
    const succeeded = results.filter((result) => !result.error);
    const rejected = results.filter((result) => result.error);

    assert.equal(succeeded.length, 1, 'Zadnji kos mora dobiti natanko en kupec.');
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].error.message, 'INSUFFICIENT_STOCK');
    pass('pri hkratni rezervaciji zadnji kos dobi samo en kupec');

    const winner = results[0].error ? buyerB : buyerA;
    const reservation = succeeded[0].data[0];
    assert.equal(reservation.status, 'CONFIRMED');
    assert.equal(Number(reservation.total_price), 5);

    const { data: qr, error: qrError } = await winner.rpc('get_reservation_qr', {
      p_reservation_id: reservation.reservation_id,
    });
    assert.ok(!qrError, qrError?.message);
    assert.match(qr[0].qr_token, /^BDQR-/);
    pass('kupec dobi QR-kodo');

    // 4. Zaposleni skenira QR-kodo in potrdi prevzem
    const employee = await signIn('zaposleni@bigdeal.test');

    const { data: verified, error: verifyError } = await employee.rpc('verify_pickup', {
      p_code: qr[0].qr_token,
    });
    assert.ok(!verifyError, verifyError?.message);
    assert.equal(verified[0].can_confirm, true);
    pass('zaposleni preveri QR-kodo');

    const { error: confirmError } = await employee.rpc('confirm_pickup', {
      p_reservation_id: reservation.reservation_id,
    });
    assert.ok(!confirmError, confirmError?.message);

    const { error: secondConfirmError } = await employee.rpc('confirm_pickup', {
      p_reservation_id: reservation.reservation_id,
    });
    assert.equal(secondConfirmError?.message, 'RESERVATION_NOT_ACTIVE');
    pass('zaposleni potrdi prevzem, ponovna potrditev ni mogoča');

    const { data: myReservations, error: myError } = await winner.rpc('get_my_reservations');
    assert.ok(!myError, myError?.message);
    const mine = myReservations.find((item) => item.reservation_id === reservation.reservation_id);
    assert.equal(mine.status, 'COMPLETED');
    pass('kupec vidi rezervacijo kot prevzeto');
  } finally {
    // Testna ponudba ne ostane javno vidna.
    await owner.rpc('set_offer_status', { p_offer_id: offerId, p_status: 'ARCHIVED' });
  }

  console.log('All API flow checks passed.');
}

main().catch((error) => {
  console.error('FAIL:', error.message);
  process.exitCode = 1;
});
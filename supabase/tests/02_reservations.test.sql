-- ============================================================
-- BigDeal testi: rezervacije kupca, zaloga, preklic in potek
-- Testi uporabljajo demo podatke iz supabase/seed.sql.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(30);

-- Pomožne funkcije obstajajo samo med testom (ROLLBACK jih odstrani).
CREATE SCHEMA test_helpers;
GRANT USAGE ON SCHEMA test_helpers TO anon, authenticated;

-- Prijava kot demo uporabnik iz seeda. Pred menjavo uporabnika pokliči RESET ROLE.
CREATE FUNCTION test_helpers.authenticate_as(p_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    SELECT id INTO v_user_id FROM auth.users WHERE email = p_email;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Testni uporabnik % ne obstaja. Ali je bil naložen seed?', p_email;
    END IF;

    PERFORM set_config(
        'request.jwt.claims',
        json_build_object('sub', v_user_id, 'role', 'authenticated', 'email', p_email)::TEXT,
        TRUE
    );
    EXECUTE 'SET LOCAL ROLE authenticated';
END;
$$;

-- Shranjevanje vrednosti (npr. ID rezervacije) med koraki testa.
CREATE FUNCTION test_helpers.remember(p_key TEXT, p_value TEXT)
RETURNS VOID
LANGUAGE sql
AS $$
    SELECT set_config('test.' || p_key, p_value, TRUE);
$$;

CREATE FUNCTION test_helpers.recall(p_key TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
    SELECT current_setting('test.' || p_key);
$$;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test_helpers TO anon, authenticated;

-- Ponudbe iz seeda:
-- 49f62909… Pekarna, rezervacijska, zaloga 12, cena 4,00 € (redna 8,00 €), termin d9e67498…
-- d09e4449… Kavarna Aroma, rezervacijska, termin 01ad77f2…
-- eb8546b3… rezervacijska, termin d5788140…
-- 93f4be27… razprodana rezervacijska ponudba, termin 89e4a2c9…
-- 4d7db72d… promocijska ponudba, 46c46337… osnutek


-- 1. Ustvarjanje rezervacije

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT test_helpers.remember('r1', reservation_id::TEXT)
FROM create_reservation(
    '49f62909-b263-5bb4-9c3c-6cc096642460',
    'd9e67498-29a7-5184-ab08-d359de4d42e4',
    2,
    '11111111-1111-1111-1111-111111111111'
);

SELECT is(
    (
        SELECT status::TEXT FROM get_my_reservations()
        WHERE reservation_id = test_helpers.recall('r1')::UUID
    ),
    'CONFIRMED',
    'Rezervacija je ustvarjena s statusom CONFIRMED'
);

SELECT is(
    (
        SELECT reservation_id::TEXT FROM create_reservation(
            '49f62909-b263-5bb4-9c3c-6cc096642460',
            'd9e67498-29a7-5184-ab08-d359de4d42e4',
            2,
            '11111111-1111-1111-1111-111111111111'
        )
    ),
    test_helpers.recall('r1'),
    'Ponovljena zahteva z istim ključem vrne isto rezervacijo'
);

SELECT is(
    (
        SELECT ARRAY[total_price, savings] FROM get_my_reservations()
        WHERE reservation_id = test_helpers.recall('r1')::UUID
    ),
    ARRAY[8.00, 8.00]::NUMERIC[],
    'Cena in prihranek sta shranjena ob rezervaciji (2 × 4,00 €)'
);

SELECT is(
    (
        SELECT ARRAY[reserved_quantity, available_quantity] FROM offer_inventory
        WHERE offer_id = '49f62909-b263-5bb4-9c3c-6cc096642460'
    ),
    ARRAY[2, 10],
    'Zaloga se zmanjša za rezervirano količino'
);

SELECT ok(
    (SELECT qr_token LIKE 'BDQR-%' FROM get_reservation_qr(test_helpers.recall('r1')::UUID)),
    'Kupec dobi QR-žeton za aktivno rezervacijo'
);

SELECT is(
    (SELECT COUNT(*) FROM notifications WHERE type = 'RESERVATION_CONFIRMED'),
    1::BIGINT,
    'Kupec prejme obvestilo o potrjeni rezervaciji'
);


-- 2. Zavrnjene rezervacije

SELECT throws_ok(
    $$SELECT * FROM create_reservation('49f62909-b263-5bb4-9c3c-6cc096642460', 'd9e67498-29a7-5184-ab08-d359de4d42e4', 50, gen_random_uuid())$$,
    'P0001', 'INSUFFICIENT_STOCK',
    'Rezervacija več kosov, kot jih je na zalogi, ni mogoča'
);

SELECT throws_ok(
    $$SELECT * FROM create_reservation('93f4be27-614c-54d4-81ed-e8e5c45e0156', '89e4a2c9-762b-567d-997a-aaf67f6c136d', 1, gen_random_uuid())$$,
    'P0001', 'INSUFFICIENT_STOCK',
    'Razprodane ponudbe ni mogoče rezervirati'
);

SELECT throws_ok(
    $$SELECT * FROM create_reservation('49f62909-b263-5bb4-9c3c-6cc096642460', '89e4a2c9-762b-567d-997a-aaf67f6c136d', 1, gen_random_uuid())$$,
    'P0001', 'PICKUP_SLOT_NOT_AVAILABLE',
    'Termin druge ponudbe ni veljaven'
);

SELECT throws_ok(
    $$SELECT * FROM create_reservation('4d7db72d-5d96-5614-a84e-3b97855c6b34', 'd9e67498-29a7-5184-ab08-d359de4d42e4', 1, gen_random_uuid())$$,
    'P0001', 'OFFER_NOT_RESERVABLE',
    'Promocijske ponudbe ni mogoče rezervirati'
);

SELECT throws_ok(
    $$SELECT * FROM create_reservation('46c46337-192d-50b1-a077-35c66ca8ac0c', 'd9e67498-29a7-5184-ab08-d359de4d42e4', 1, gen_random_uuid())$$,
    'P0001', 'OFFER_NOT_AVAILABLE',
    'Osnutka ponudbe ni mogoče rezervirati'
);

SELECT throws_ok(
    $$SELECT * FROM create_reservation('49f62909-b263-5bb4-9c3c-6cc096642460', 'd9e67498-29a7-5184-ab08-d359de4d42e4', 0, gen_random_uuid())$$,
    'P0001', 'INVALID_QUANTITY',
    'Količina mora biti vsaj 1'
);


-- 3. Omejitev količine na kupca

RESET ROLE;
UPDATE offer_inventory
SET max_quantity_per_user = 2
WHERE offer_id = 'd09e4449-bd18-570c-94dd-a605dd7f9654';

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT test_helpers.remember('r2', reservation_id::TEXT)
FROM create_reservation(
    'd09e4449-bd18-570c-94dd-a605dd7f9654',
    '01ad77f2-04e3-5865-8b1c-64a3ec5ad450',
    2,
    gen_random_uuid()
);

SELECT throws_ok(
    $$SELECT * FROM create_reservation('d09e4449-bd18-570c-94dd-a605dd7f9654', '01ad77f2-04e3-5865-8b1c-64a3ec5ad450', 1, gen_random_uuid())$$,
    'P0001', 'QUANTITY_LIMIT_EXCEEDED',
    'Kupec ne more preseči omejitve količine na kupca'
);


-- 4. Preklic s strani kupca

SELECT lives_ok(
    format('SELECT cancel_reservation(%L)', test_helpers.recall('r2')),
    'Kupec lahko prekliče rezervacijo pred začetkom termina'
);

SELECT is(
    (
        SELECT reserved_quantity FROM offer_inventory
        WHERE offer_id = 'd09e4449-bd18-570c-94dd-a605dd7f9654'
    ),
    0,
    'Preklic sprosti rezervirano količino'
);

SELECT throws_ok(
    format('SELECT cancel_reservation(%L)', test_helpers.recall('r2')),
    'P0001', 'RESERVATION_NOT_ACTIVE',
    'Iste rezervacije ni mogoče preklicati dvakrat'
);

SELECT throws_ok(
    format('SELECT * FROM get_reservation_qr(%L)', test_helpers.recall('r2')),
    'P0001', 'RESERVATION_NOT_ACTIVE',
    'Preklicana rezervacija nima QR-kode'
);


-- 5. Pregled lastnih rezervacij

SELECT is(
    (SELECT COUNT(*) FROM get_my_reservations()),
    2::BIGINT,
    'Kupec vidi svoji 2 rezervaciji'
);

SELECT is(
    (SELECT COUNT(*) FROM get_my_reservations('CONFIRMED')),
    1::BIGINT,
    'Filter po statusu vrne samo aktivne rezervacije'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('zaposleni@bigdeal.test');

SELECT is(
    (SELECT COUNT(*) FROM reservations),
    0::BIGINT,
    'Drug uporabnik ne vidi kupčevih rezervacij v tabeli'
);


-- 6. Neposredno spreminjanje ni dovoljeno

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT throws_ok(
    $$UPDATE reservations SET status = 'COMPLETED'$$,
    '42501', NULL,
    'Kupec ne more neposredno spremeniti statusa rezervacije'
);

SELECT throws_ok(
    'UPDATE offer_inventory SET total_quantity = 999',
    '42501', NULL,
    'Kupec ne more neposredno spremeniti zaloge'
);


-- 7. Shranjene ponudbe in priljubljena podjetja

SELECT lives_ok(
    $$INSERT INTO saved_offers (user_id, offer_id)
      VALUES (auth.uid(), '4d7db72d-5d96-5614-a84e-3b97855c6b34')$$,
    'Kupec lahko shrani javno ponudbo'
);

SELECT lives_ok(
    $$INSERT INTO favorite_businesses (user_id, business_id)
      VALUES (auth.uid(), '9bdba22f-c418-52f7-9c88-85c794f2cee8')$$,
    'Kupec lahko doda podjetje med priljubljene'
);

SELECT is(
    (SELECT COUNT(*) FROM get_saved_offers()),
    1::BIGINT,
    'get_saved_offers vrne shranjeno ponudbo'
);

SELECT throws_ok(
    $$INSERT INTO saved_offers (user_id, offer_id)
      VALUES (auth.uid(), '46c46337-192d-50b1-a077-35c66ca8ac0c')$$,
    '42501', NULL,
    'Osnutka ponudbe ni mogoče shraniti'
);

SELECT throws_ok(
    $$INSERT INTO saved_offers (user_id, offer_id)
      VALUES (gen_random_uuid(), '4d7db72d-5d96-5614-a84e-3b97855c6b34')$$,
    '42501', NULL,
    'Ponudbe ni mogoče shraniti v imenu drugega uporabnika'
);


-- 8. Samodejni potek rezervacije

SELECT test_helpers.remember('r3', reservation_id::TEXT)
FROM create_reservation(
    'eb8546b3-9b50-5a86-8fe7-eb5b159c8b6b',
    'd5788140-b0e9-57f7-a523-88ef695c8209',
    1,
    gen_random_uuid()
);

-- Simuliramo pretečen čas: konec termina je že mimo.
RESET ROLE;
UPDATE reservations
SET created_at = NOW() - INTERVAL '2 days',
    expires_at = NOW() - INTERVAL '1 minute'
WHERE id = test_helpers.recall('r3')::UUID;

UPDATE reservation_tokens
SET created_at = NOW() - INTERVAL '2 days'
WHERE reservation_id = test_helpers.recall('r3')::UUID;

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    (
        SELECT status::TEXT FROM get_my_reservations()
        WHERE reservation_id = test_helpers.recall('r3')::UUID
    ),
    'EXPIRED',
    'Rezervacija po koncu termina samodejno poteče'
);

SELECT is(
    (
        SELECT reserved_quantity FROM offer_inventory
        WHERE offer_id = 'eb8546b3-9b50-5a86-8fe7-eb5b159c8b6b'
    ),
    0,
    'Potek rezervacije sprosti zalogo'
);

SELECT is(
    (SELECT COUNT(*) FROM notifications WHERE type = 'RESERVATION_EXPIRED'),
    1::BIGINT,
    'Kupec prejme obvestilo o poteku rezervacije'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
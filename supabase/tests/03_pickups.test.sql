-- ============================================================
-- BigDeal testi: preverjanje QR-kode in potrjevanje prevzema
-- Testi uporabljajo demo podatke iz supabase/seed.sql.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(21);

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

-- Demo računi:
-- kupec@bigdeal.test      kupec
-- zaposleni@bigdeal.test  zaposleni v Pekarni Zlato Zrno (rezervacije in prevzemi)
-- ponudnik@bigdeal.test   lastnik Pekarne Zlato Zrno in Kavarne Aroma


-- 1. Priprava: kupec ustvari rezervacije

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

-- Pekarna: rezervacija za prevzem
SELECT test_helpers.remember('r1', reservation_id::TEXT),
       test_helpers.remember('r1_code', reservation_code)
FROM create_reservation(
    '49f62909-b263-5bb4-9c3c-6cc096642460',
    'd9e67498-29a7-5184-ab08-d359de4d42e4',
    2,
    gen_random_uuid()
);

SELECT test_helpers.remember('r1_token', qr_token)
FROM get_reservation_qr(test_helpers.recall('r1')::UUID);

-- Kavarna Aroma: rezervacija drugega podjetja
SELECT test_helpers.remember('r2_code', reservation_code)
FROM create_reservation(
    'd09e4449-bd18-570c-94dd-a605dd7f9654',
    '01ad77f2-04e3-5865-8b1c-64a3ec5ad450',
    1,
    gen_random_uuid()
);

-- Pekarna: rezervacija za preizkus zamenjave QR-kode in preklica ponudnika
SELECT test_helpers.remember('r3', reservation_id::TEXT),
       test_helpers.remember('r3_old_token', qr_token)
FROM create_reservation(
    'eb8546b3-9b50-5a86-8fe7-eb5b159c8b6b',
    'd5788140-b0e9-57f7-a523-88ef695c8209',
    1,
    gen_random_uuid()
);

-- Ponovno odprta QR-koda razveljavi prejšnjo
SELECT test_helpers.remember('r3_new_token', qr_token)
FROM get_reservation_qr(test_helpers.recall('r3')::UUID);

SELECT throws_ok(
    format('SELECT * FROM verify_pickup(%L)', test_helpers.recall('r1_code')),
    'P0001', 'INVALID_CODE',
    'Kupec ne more preverjati prevzemov'
);


-- 2. Zaposleni preveri rezervacijo

RESET ROLE;
SELECT test_helpers.authenticate_as('zaposleni@bigdeal.test');

SELECT is(
    (
        SELECT ARRAY[business_name, role::TEXT]
        FROM get_my_businesses()
    ),
    ARRAY['Pekarna Zlato Zrno', 'EMPLOYEE'],
    'Zaposleni je član Pekarne Zlato Zrno'
);

SELECT ok(
    (
        SELECT can_confirm_pickups AND can_manage_reservations AND NOT can_manage_offers
        FROM get_my_businesses()
    ),
    'Zaposleni ima samo pooblastila za rezervacije in prevzeme'
);

SELECT ok(
    (
        SELECT can_confirm AND quantity = 2 AND customer_first_name = 'Ana'
        FROM verify_pickup(test_helpers.recall('r1_token'))
    ),
    'Skenirana QR-koda vrne podatke rezervacije'
);

SELECT is(
    (SELECT reservation_id::TEXT FROM verify_pickup(lower(test_helpers.recall('r1_code')))),
    test_helpers.recall('r1'),
    'Ročni vnos kode deluje ne glede na velikost črk'
);

SELECT throws_ok(
    $$SELECT * FROM verify_pickup('BDQR-neveljavna-koda')$$,
    'P0001', 'INVALID_CODE',
    'Neveljavna QR-koda je zavrnjena'
);

SELECT throws_ok(
    format('SELECT * FROM verify_pickup(%L)', test_helpers.recall('r2_code')),
    'P0001', 'INVALID_CODE',
    'Rezervacija drugega podjetja ni dostopna'
);

SELECT throws_ok(
    format('SELECT * FROM verify_pickup(%L)', test_helpers.recall('r3_old_token')),
    'P0001', 'INVALID_CODE',
    'Zamenjana (stara) QR-koda ni več veljavna'
);

SELECT ok(
    (SELECT can_confirm FROM verify_pickup(test_helpers.recall('r3_new_token'))),
    'Nova QR-koda je veljavna'
);


-- 3. Potrditev prevzema

SELECT lives_ok(
    format('SELECT confirm_pickup(%L)', test_helpers.recall('r1')),
    'Zaposleni potrdi prevzem'
);

SELECT ok(
    (
        SELECT status = 'COMPLETED' AND NOT can_confirm AND completed_at IS NOT NULL
        FROM verify_pickup(test_helpers.recall('r1_code'))
    ),
    'Rezervacija ima po potrditvi status COMPLETED'
);

SELECT throws_ok(
    format('SELECT confirm_pickup(%L)', test_helpers.recall('r1')),
    'P0001', 'RESERVATION_NOT_ACTIVE',
    'Istega prevzema ni mogoče potrditi dvakrat'
);

SELECT is(
    (
        SELECT ARRAY[reserved_quantity, collected_quantity] FROM offer_inventory
        WHERE offer_id = '49f62909-b263-5bb4-9c3c-6cc096642460'
    ),
    ARRAY[0, 2],
    'Prevzeta količina se prenese iz rezervirane v prevzeto'
);


-- 4. Pregled rezervacij podjetja

SELECT is(
    (SELECT COUNT(*) FROM get_business_reservations('9bdba22f-c418-52f7-9c88-85c794f2cee8')),
    2::BIGINT,
    'Zaposleni vidi rezervacije Pekarne'
);

SELECT throws_ok(
    $$SELECT * FROM get_business_reservations('e8795f5c-bc0a-50a2-814c-77ef81a2f4af')$$,
    'P0001', 'FORBIDDEN',
    'Zaposleni ne vidi rezervacij drugega podjetja'
);

SELECT throws_ok(
    $$SELECT create_offer('dad89dbe-0320-5725-bf3a-adcf3826a66e', (SELECT id FROM categories WHERE slug = 'other'), 'PROMOTION', 'Test')$$,
    'P0001', 'FORBIDDEN',
    'Zaposleni brez pooblastila ne more ustvariti ponudbe'
);


-- 5. Preklic s strani ponudnika

RESET ROLE;
SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT throws_ok(
    format('SELECT provider_cancel_reservation(%L, %L)', test_helpers.recall('r3'), ' '),
    'P0001', 'REASON_REQUIRED',
    'Ponudnik mora navesti razlog preklica'
);

SELECT lives_ok(
    format('SELECT provider_cancel_reservation(%L, %L)', test_helpers.recall('r3'), 'Zmanjkalo je izdelkov.'),
    'Ponudnik prekliče rezervacijo z razlogom'
);


-- 6. Obvestila kupcu

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    (SELECT COUNT(*) FROM notifications WHERE type = 'RESERVATION_COMPLETED'),
    1::BIGINT,
    'Kupec prejme obvestilo o prevzemu'
);

SELECT is(
    (SELECT COUNT(*) FROM notifications WHERE type = 'RESERVATION_CANCELLED_BY_PROVIDER'),
    1::BIGINT,
    'Kupec prejme obvestilo o preklicu ponudnika'
);

SELECT throws_ok(
    format('SELECT * FROM get_reservation_qr(%L)', test_helpers.recall('r1')),
    'P0001', 'RESERVATION_NOT_ACTIVE',
    'Prevzeta rezervacija nima več QR-kode'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
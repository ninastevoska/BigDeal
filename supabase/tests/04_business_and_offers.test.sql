-- ============================================================
-- BigDeal testi: podjetja, ponudbe, ekipa in administracija
-- Testi uporabljajo demo podatke iz supabase/seed.sql.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(37);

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

-- Pekarna Zlato Zrno: podjetje 9bdba22f…, poslovalnica dad89dbe…


-- 1. Lastnik ustvari in objavi rezervacijsko ponudbo

SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT is(
    (SELECT COUNT(*) FROM get_my_businesses()),
    2::BIGINT,
    'Lastnik upravlja dve podjetji'
);

SELECT test_helpers.remember('o1', create_offer(
    'dad89dbe-0320-5725-bf3a-adcf3826a66e',
    (SELECT id FROM categories WHERE slug = 'food-and-drinks'),
    'RESERVABLE',
    'Testni paket',
    'Opis testnega paketa',
    NULL,
    10, 6, NULL, NULL,
    NOW(), NOW() + INTERVAL '7 days',
    5, 2
)::TEXT);

SELECT is(
    (
        SELECT ARRAY[status::TEXT, discount_percentage::TEXT]
        FROM offers WHERE id = test_helpers.recall('o1')::UUID
    ),
    ARRAY['DRAFT', '40.00'],
    'Nova ponudba je osnutek z izračunanim popustom 40 %'
);

SELECT throws_ok(
    format('SELECT set_offer_status(%L, %L)', test_helpers.recall('o1'), 'ACTIVE'),
    'P0001', 'NO_PICKUP_SLOTS',
    'Rezervacijske ponudbe brez termina ni mogoče objaviti'
);

SELECT test_helpers.remember('s1', add_pickup_slot(
    test_helpers.recall('o1')::UUID,
    NOW() + INTERVAL '1 day',
    NOW() + INTERVAL '1 day 2 hours'
)::TEXT);

SELECT throws_ok(
    format('SELECT set_offer_status(%L, %L)', test_helpers.recall('o1'), 'ACTIVE'),
    'P0001', 'OFFER_INCOMPLETE',
    'Ponudbe brez fotografije ni mogoče objaviti'
);

SELECT lives_ok(
    format(
        $$SELECT update_offer(%L, (SELECT id FROM categories WHERE slug = 'food-and-drinks'),
            'Testni paket', 'Opis testnega paketa', '9bdba22f-c418-52f7-9c88-85c794f2cee8/test.jpg',
            10, 6, NULL, NULL, NOW(), NOW() + INTERVAL '7 days')$$,
        test_helpers.recall('o1')
    ),
    'Lastnik doda fotografijo ponudbi'
);

SELECT lives_ok(
    format('SELECT set_offer_status(%L, %L)', test_helpers.recall('o1'), 'ACTIVE'),
    'Popolna ponudba potrjenega podjetja se objavi'
);


-- 2. Neveljavni vnosi

SELECT throws_ok(
    format($$SELECT add_pickup_slot(%L, NOW() + INTERVAL '2 hours', NOW())$$, test_helpers.recall('o1')),
    'P0001', 'INVALID_PICKUP_SLOT',
    'Termin, ki se konča pred začetkom, ni veljaven'
);

SELECT throws_ok(
    $$SELECT create_offer('dad89dbe-0320-5725-bf3a-adcf3826a66e', (SELECT id FROM categories WHERE slug = 'other'), 'RESERVABLE', 'Test', NULL, NULL, 5, 9)$$,
    'P0001', 'VALIDATION_ERROR',
    'Znižana cena ne sme biti višja od redne'
);

SELECT throws_ok(
    $$SELECT create_offer('2f00eba4-e070-5127-a4e1-8e1d217ad52a', (SELECT id FROM categories WHERE slug = 'other'), 'PROMOTION', 'Test')$$,
    'P0001', 'FORBIDDEN',
    'Lastnik ne more ustvariti ponudbe v tujem podjetju'
);


-- 3. Kupec rezervira novo ponudbo

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    (SELECT COUNT(*) FROM search_offers(p_search => 'Testni paket')),
    1::BIGINT,
    'Objavljena ponudba je vidna v iskanju'
);

SELECT lives_ok(
    format(
        'SELECT * FROM create_reservation(%L, %L, 2, gen_random_uuid())',
        test_helpers.recall('o1'), test_helpers.recall('s1')
    ),
    'Kupec rezervira novo ponudbo'
);


-- 4. Zaloga in stanja ponudbe

RESET ROLE;
SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT throws_ok(
    format('SELECT set_offer_inventory(%L, 1)', test_helpers.recall('o1')),
    'P0001', 'QUANTITY_BELOW_RESERVED',
    'Zaloge ni mogoče zmanjšati pod rezervirano količino'
);

SELECT lives_ok(
    format('SELECT set_offer_inventory(%L, 20, 5)', test_helpers.recall('o1')),
    'Lastnik poveča zalogo'
);

SELECT lives_ok(
    format('SELECT set_offer_status(%L, %L)', test_helpers.recall('o1'), 'PAUSED'),
    'Lastnik začasno ustavi ponudbo'
);

SELECT throws_ok(
    format('SELECT set_offer_status(%L, %L)', test_helpers.recall('o1'), 'DRAFT'),
    'P0001', 'INVALID_STATUS_TRANSITION',
    'Objavljene ponudbe ni mogoče vrniti v osnutek'
);

SELECT ok(
    (SELECT COUNT(*) > 0 FROM notifications WHERE type = 'NEW_RESERVATION'),
    'Lastnik prejme obvestilo o novi rezervaciji'
);

SELECT ok(
    (
        SELECT active_offers > 0 AND total_reservations >= 1
        FROM get_business_statistics('9bdba22f-c418-52f7-9c88-85c794f2cee8')
    ),
    'Statistika vrne podatke o ponudbah in rezervacijah'
);


-- 5. Ekipa in pooblastila

SELECT test_helpers.remember('invitation', token)
FROM invite_employee(
    '9bdba22f-c418-52f7-9c88-85c794f2cee8',
    'Kupec@BigDeal.test',
    p_can_confirm_pickups => TRUE
);

SELECT is(
    (SELECT email FROM business_invitations WHERE status = 'PENDING'),
    'kupec@bigdeal.test',
    'Povabilo je shranjeno z normaliziranim e-poštnim naslovom'
);

SELECT throws_ok(
    $$SELECT * FROM invite_employee('9bdba22f-c418-52f7-9c88-85c794f2cee8', 'zaposleni@bigdeal.test')$$,
    'P0001', 'ALREADY_MEMBER',
    'Obstoječega člana ni mogoče znova povabiti'
);

SELECT throws_ok(
    $$SELECT revoke_member('9bdba22f-c418-52f7-9c88-85c794f2cee8', auth.uid())$$,
    'P0001', 'CANNOT_MODIFY_OWNER',
    'Lastniku ni mogoče odvzeti dostopa'
);

RESET ROLE;
SELECT test_helpers.remember('employee_id', id::TEXT)
FROM auth.users WHERE email = 'zaposleni@bigdeal.test';
SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT lives_ok(
    format(
        $$SELECT update_member_permissions('9bdba22f-c418-52f7-9c88-85c794f2cee8', %L,
            FALSE, TRUE, TRUE, FALSE, TRUE, FALSE)$$,
        test_helpers.recall('employee_id')
    ),
    'Lastnik zaposlenemu dodeli upravljanje ekipe'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('zaposleni@bigdeal.test');

SELECT throws_ok(
    $$SELECT * FROM invite_employee('9bdba22f-c418-52f7-9c88-85c794f2cee8', 'novi@bigdeal.test', p_can_manage_offers => TRUE)$$,
    'P0001', 'PERMISSION_ESCALATION',
    'Zaposleni ne more dodeliti pooblastila, ki ga sam nima'
);

SELECT is(
    (SELECT COUNT(*) FROM list_business_members('9bdba22f-c418-52f7-9c88-85c794f2cee8')),
    2::BIGINT,
    'Zaposleni z upravljanjem ekipe vidi člane podjetja'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    accept_invitation(test_helpers.recall('invitation')),
    '9bdba22f-c418-52f7-9c88-85c794f2cee8'::UUID,
    'Povabljeni uporabnik sprejme povabilo'
);

SELECT throws_ok(
    format('SELECT accept_invitation(%L)', test_helpers.recall('invitation')),
    'P0001', 'INVITATION_NOT_FOUND',
    'Povabila ni mogoče uporabiti dvakrat'
);


-- 6. Registracija novega podjetja in administracija

SELECT test_helpers.remember('b1', register_business(
    'Testna trgovina', 'Testna trgovina d.o.o.', '1234567000', 'SI12345678',
    'test@trgovina.si', 'Testna trgovina Center', 'Glavna ulica 1', 'Ptuj', '2250',
    46.42, 15.87
)::TEXT);

SELECT is(
    (
        SELECT ARRAY[verification_status::TEXT, role::TEXT]
        FROM get_my_businesses()
        WHERE business_id = test_helpers.recall('b1')::UUID
    ),
    ARRAY['PENDING', 'OWNER'],
    'Novo podjetje čaka na potrditev, uporabnik je lastnik'
);

SELECT throws_ok(
    $$SELECT register_business('X', 'X d.o.o.', '1234567000', 'SI99999999', 'x@x.si', 'X', 'X 1', 'Ljubljana', '1000', 46, 14)$$,
    'P0001', 'BUSINESS_ALREADY_REGISTERED',
    'Podjetja z isto matično številko ni mogoče registrirati dvakrat'
);

SELECT throws_ok(
    $$SELECT register_business('Y', 'Y d.o.o.', '7777777000', 'SI77777777', 'y@y.si', 'Y', 'Y 1', 'Ljubljana', '1000', 146, 14)$$,
    'P0001', 'INVALID_COORDINATES',
    'Neveljavne koordinate so zavrnjene'
);

SELECT test_helpers.remember('l1', location_id::TEXT)
FROM get_my_businesses()
WHERE business_id = test_helpers.recall('b1')::UUID;

SELECT lives_ok(
    format(
        'SELECT set_opening_hours(%L, %L)',
        test_helpers.recall('l1'),
        '[{"day_of_week": 1, "opens_at": "08:00", "closes_at": "16:00"}]'
    ),
    'Lastnik nastavi odpiralni čas'
);

SELECT throws_ok(
    format(
        'SELECT set_opening_hours(%L, %L)',
        test_helpers.recall('l1'),
        '[{"day_of_week": 9, "opens_at": "08:00", "closes_at": "16:00"}]'
    ),
    'P0001', 'INVALID_OPENING_HOURS',
    'Neveljaven dan v tednu je zavrnjen'
);

SELECT test_helpers.remember('o2', create_offer(
    test_helpers.recall('l1')::UUID,
    (SELECT id FROM categories WHERE slug = 'other'),
    'PROMOTION',
    'Testna akcija',
    'Opis akcije',
    'test/akcija.jpg',
    NULL, NULL, 10, NULL,
    NOW(), NOW() + INTERVAL '5 days'
)::TEXT);

SELECT throws_ok(
    format('SELECT set_offer_status(%L, %L)', test_helpers.recall('o2'), 'ACTIVE'),
    'P0001', 'BUSINESS_NOT_VERIFIED',
    'Nepotrjeno podjetje ne more objaviti ponudbe'
);

SELECT throws_ok(
    format('SELECT admin_verify_business(%L)', test_helpers.recall('b1')),
    'P0001', 'FORBIDDEN',
    'Navaden uporabnik ne more potrditi podjetja'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('admin@bigdeal.test');

SELECT is(
    (SELECT COUNT(*) FROM businesses WHERE verification_status = 'PENDING'),
    1::BIGINT,
    'Administrator vidi podjetje, ki čaka na potrditev'
);

SELECT lives_ok(
    format('SELECT admin_verify_business(%L)', test_helpers.recall('b1')),
    'Administrator potrdi podjetje'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT lives_ok(
    format('SELECT set_offer_status(%L, %L)', test_helpers.recall('o2'), 'ACTIVE'),
    'Po potrditvi podjetje lahko objavi ponudbo'
);

SELECT is(
    (SELECT COUNT(*) FROM notifications WHERE type = 'BUSINESS_VERIFIED'),
    1::BIGINT,
    'Lastnik prejme obvestilo o potrditvi podjetja'
);


-- 7. Zgodovina dejanj

RESET ROLE;

SELECT ok(
    (
        SELECT COUNT(DISTINCT action) >= 10
        FROM audit_logs
        WHERE created_at >= transaction_timestamp()
    ),
    'Ključna poslovna dejanja so zabeležena v zgodovini'
);

SELECT * FROM finish();

ROLLBACK;
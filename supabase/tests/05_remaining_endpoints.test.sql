-- ============================================================
-- BigDeal testi: preostali endpointi, robni primeri in
-- lastni podatki uporabnika
-- Testi uporabljajo demo podatke iz supabase/seed.sql.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(51);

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

-- Pekarna Zlato Zrno (lastnik ponudnik@, zaposleni zaposleni@):
--   podjetje 9bdba22f…, poslovalnica dad89dbe…
--   rezervacijske ponudbe 49f62909… (termina d9e67498…, 1802136b…), 0620a515… (termin 09bf1ced…)
--   promocijska ponudba 6610da27…
-- Kavarna Aroma (lastnik ponudnik@): rezervacijska ponudba a99bc841… (termin b193ae7e…)
-- Druga podjetja: promocijska ponudba 4d7db72d…


-- 1. Urejanje podjetja in poslovalnice

SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT lives_ok(
    $$SELECT update_business('9bdba22f-c418-52f7-9c88-85c794f2cee8', 'Pekarna Zlato Zrno Plus', 'info@zlatozrno.si', 'Nov opis')$$,
    'Lastnik uredi podatke podjetja'
);

SELECT is(
    (SELECT name FROM businesses WHERE id = '9bdba22f-c418-52f7-9c88-85c794f2cee8'),
    'Pekarna Zlato Zrno Plus',
    'Sprememba imena podjetja je shranjena'
);

SELECT lives_ok(
    $$SELECT update_business_location('dad89dbe-0320-5725-bf3a-adcf3826a66e', 'Pekarna Center', 'Glavni trg 7', 'Maribor', '2000', 46.5580, 15.6450)$$,
    'Lastnik uredi naslov in lokacijo poslovalnice'
);

SELECT is(
    (SELECT street_address FROM business_locations WHERE id = 'dad89dbe-0320-5725-bf3a-adcf3826a66e'),
    'Glavni trg 7',
    'Sprememba naslova poslovalnice je shranjena'
);

SELECT throws_ok(
    $$SELECT update_business_location('dad89dbe-0320-5725-bf3a-adcf3826a66e', 'X', 'X 1', 'Maribor', '2000', 95, 15)$$,
    'P0001', 'INVALID_COORDINATES',
    'Neveljavne koordinate poslovalnice so zavrnjene'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('zaposleni@bigdeal.test');

SELECT throws_ok(
    $$SELECT update_business('9bdba22f-c418-52f7-9c88-85c794f2cee8', 'X', 'x@x.si')$$,
    'P0001', 'FORBIDDEN',
    'Zaposleni ne more urejati podatkov podjetja'
);

SELECT throws_ok(
    $$SELECT update_offer('49f62909-b263-5bb4-9c3c-6cc096642460', (SELECT id FROM categories WHERE slug = 'other'), 'X')$$,
    'P0001', 'FORBIDDEN',
    'Zaposleni brez pooblastila ne more urejati ponudbe'
);

SELECT throws_ok(
    $$SELECT * FROM get_business_statistics('9bdba22f-c418-52f7-9c88-85c794f2cee8')$$,
    'P0001', 'FORBIDDEN',
    'Zaposleni brez pooblastila ne vidi statistike'
);

SELECT throws_ok(
    $$SELECT * FROM list_business_members('9bdba22f-c418-52f7-9c88-85c794f2cee8')$$,
    'P0001', 'FORBIDDEN',
    'Zaposleni brez pooblastila ne vidi članov ekipe'
);


-- 2. Termini prevzema

RESET ROLE;
SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT lives_ok(
    $$SELECT deactivate_pickup_slot('d9e67498-29a7-5184-ab08-d359de4d42e4')$$,
    'Lastnik deaktivira termin prevzema'
);

SELECT throws_ok(
    $$SELECT add_pickup_slot('6610da27-ad97-5af2-92fb-6a60db0384b8', NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 1 hour')$$,
    'P0001', 'OFFER_NOT_RESERVABLE',
    'Promocijska ponudba nima terminov prevzema'
);

SELECT throws_ok(
    $$SELECT set_offer_inventory('6610da27-ad97-5af2-92fb-6a60db0384b8', 10)$$,
    'P0001', 'OFFER_NOT_RESERVABLE',
    'Promocijska ponudba nima zaloge'
);

SELECT throws_ok(
    $$SELECT create_offer('dad89dbe-0320-5725-bf3a-adcf3826a66e', gen_random_uuid(), 'PROMOTION', 'Test')$$,
    'P0001', 'CATEGORY_NOT_FOUND',
    'Ponudbe ni mogoče ustvariti v neobstoječi kategoriji'
);

-- Termin z omejitvijo ene rezervacije
SELECT test_helpers.remember('small_slot', add_pickup_slot(
    '49f62909-b263-5bb4-9c3c-6cc096642460',
    NOW() + INTERVAL '3 days',
    NOW() + INTERVAL '3 days 1 hour',
    1
)::TEXT);

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT throws_ok(
    $$SELECT * FROM create_reservation('49f62909-b263-5bb4-9c3c-6cc096642460', 'd9e67498-29a7-5184-ab08-d359de4d42e4', 1, gen_random_uuid())$$,
    'P0001', 'PICKUP_SLOT_NOT_AVAILABLE',
    'Deaktiviranega termina ni mogoče izbrati'
);

SELECT lives_ok(
    format(
        'SELECT * FROM create_reservation(%L, %L, 1, gen_random_uuid())',
        '49f62909-b263-5bb4-9c3c-6cc096642460', test_helpers.recall('small_slot')
    ),
    'Prva rezervacija v terminu z omejitvijo uspe'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('admin@bigdeal.test');

SELECT throws_ok(
    format(
        'SELECT * FROM create_reservation(%L, %L, 1, gen_random_uuid())',
        '49f62909-b263-5bb4-9c3c-6cc096642460', test_helpers.recall('small_slot')
    ),
    'P0001', 'PICKUP_SLOT_FULL',
    'Ko je termin zaseden, drug kupec ne more rezervirati'
);


-- 3. Časovne omejitve rezervacije

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT test_helpers.remember('late', reservation_id::TEXT)
FROM create_reservation(
    'a99bc841-0653-57a5-9d16-eade1975732e',
    'b193ae7e-2463-5330-a8c4-ca1918b910be',
    1,
    gen_random_uuid()
);

SELECT test_helpers.remember('expired', reservation_id::TEXT)
FROM create_reservation(
    '0620a515-73b3-59a3-a48f-1b477356aa4e',
    '09bf1ced-c693-59ff-ab57-741ee95a940e',
    1,
    gen_random_uuid()
);

-- Termin se je že začel; konec rezervacije »expired« je že mimo.
RESET ROLE;
UPDATE pickup_slots
SET starts_at = NOW() - INTERVAL '1 hour'
WHERE id = 'b193ae7e-2463-5330-a8c4-ca1918b910be';

UPDATE reservations
SET created_at = NOW() - INTERVAL '2 days',
    expires_at = NOW() - INTERVAL '1 minute'
WHERE id = test_helpers.recall('expired')::UUID;

UPDATE reservation_tokens
SET created_at = NOW() - INTERVAL '2 days'
WHERE reservation_id = test_helpers.recall('expired')::UUID;

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT throws_ok(
    format('SELECT cancel_reservation(%L)', test_helpers.recall('late')),
    'P0001', 'CANCELLATION_WINDOW_CLOSED',
    'Po začetku termina kupec ne more preklicati rezervacije'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('zaposleni@bigdeal.test');

SELECT throws_ok(
    format('SELECT confirm_pickup(%L)', test_helpers.recall('expired')),
    'P0001', 'RESERVATION_EXPIRED',
    'Potekle rezervacije ni mogoče prevzeti'
);

SELECT throws_ok(
    format('SELECT provider_cancel_reservation(%L, %L)', test_helpers.recall('late'), 'Razlog'),
    'P0001', 'FORBIDDEN',
    'Zaposleni ne more preklicati rezervacije drugega podjetja'
);


-- 4. Arhiviranje ponudb

RESET ROLE;
SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT lives_ok(
    $$SELECT set_offer_status('6610da27-ad97-5af2-92fb-6a60db0384b8', 'ARCHIVED')$$,
    'Lastnik arhivira ponudbo'
);

SELECT throws_ok(
    $$SELECT update_offer('6610da27-ad97-5af2-92fb-6a60db0384b8', (SELECT id FROM categories WHERE slug = 'food-and-drinks'), 'X')$$,
    'P0001', 'OFFER_ARCHIVED',
    'Arhivirane ponudbe ni mogoče urejati'
);

SELECT throws_ok(
    $$SELECT set_offer_status('6610da27-ad97-5af2-92fb-6a60db0384b8', 'ACTIVE')$$,
    'P0001', 'OFFER_ARCHIVED',
    'Arhivirane ponudbe ni mogoče znova objaviti'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    (SELECT COUNT(*) FROM search_offers(p_search => 'polnozrnati')),
    0::BIGINT,
    'Arhivirana ponudba ni več vidna v iskanju'
);

INSERT INTO saved_offers (user_id, offer_id)
VALUES (auth.uid(), '4d7db72d-5d96-5614-a84e-3b97855c6b34');

SELECT throws_ok(
    $$SELECT admin_archive_offer('4d7db72d-5d96-5614-a84e-3b97855c6b34', 'Zavajajoče')$$,
    'P0001', 'FORBIDDEN',
    'Navaden uporabnik ne more odstraniti ponudbe'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('admin@bigdeal.test');

SELECT throws_ok(
    $$SELECT admin_archive_offer('4d7db72d-5d96-5614-a84e-3b97855c6b34', ' ')$$,
    'P0001', 'REASON_REQUIRED',
    'Administrator mora navesti razlog odstranitve'
);

SELECT lives_ok(
    $$SELECT admin_archive_offer('4d7db72d-5d96-5614-a84e-3b97855c6b34', 'Zavajajoča ponudba')$$,
    'Administrator odstrani neustrezno ponudbo'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    (
        SELECT is_available FROM get_saved_offers()
        WHERE offer_id = '4d7db72d-5d96-5614-a84e-3b97855c6b34'
    ),
    FALSE,
    'Shranjena odstranjena ponudba je označena kot nerazpoložljiva'
);


-- 5. Zavrnitev podjetja

SELECT test_helpers.remember('b1', register_business(
    'Zavrnjena trgovina', 'Zavrnjena trgovina d.o.o.', '5555555000', 'SI55555555',
    'z@trgovina.si', 'Zavrnjena trgovina', 'Ulica 1', 'Celje', '3000', 46.23, 15.26
)::TEXT);

RESET ROLE;
SELECT test_helpers.authenticate_as('admin@bigdeal.test');

SELECT throws_ok(
    format('SELECT admin_reject_business(%L, %L)', test_helpers.recall('b1'), ''),
    'P0001', 'REASON_REQUIRED',
    'Zavrnitev podjetja zahteva razlog'
);

SELECT lives_ok(
    format('SELECT admin_reject_business(%L, %L)', test_helpers.recall('b1'), 'Manjka dokazilo o zastopanju.'),
    'Administrator zavrne podjetje z razlogom'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    (
        SELECT ARRAY[verification_status::TEXT, rejection_reason]
        FROM get_my_businesses()
        WHERE business_id = test_helpers.recall('b1')::UUID
    ),
    ARRAY['REJECTED', 'Manjka dokazilo o zastopanju.'],
    'Lastnik vidi zavrnitev in razlog'
);

SELECT is(
    (SELECT COUNT(*) FROM notifications WHERE type = 'BUSINESS_REJECTED'),
    1::BIGINT,
    'Lastnik prejme obvestilo o zavrnitvi'
);

SELECT lives_ok(
    format('SELECT update_business(%L, %L, %L)', test_helpers.recall('b1'), 'Zavrnjena trgovina', 'z@trgovina.si'),
    'Lastnik popravi podatke zavrnjenega podjetja'
);

SELECT is(
    (
        SELECT verification_status::TEXT FROM get_my_businesses()
        WHERE business_id = test_helpers.recall('b1')::UUID
    ),
    'PENDING',
    'Popravljeno podjetje se znova pošlje v preverjanje'
);


-- 6. Povabila in člani ekipe

RESET ROLE;
SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT test_helpers.remember('inv_revoke', invitation_id::TEXT)
FROM invite_employee('9bdba22f-c418-52f7-9c88-85c794f2cee8', 'preklic@bigdeal.test');

SELECT lives_ok(
    format('SELECT revoke_invitation(%L)', test_helpers.recall('inv_revoke')),
    'Lastnik prekliče nesprejeto povabilo'
);

SELECT throws_ok(
    format('SELECT revoke_invitation(%L)', test_helpers.recall('inv_revoke')),
    'P0001', 'INVITATION_NOT_PENDING',
    'Preklicanega povabila ni mogoče preklicati znova'
);

SELECT test_helpers.remember('inv_other', token)
FROM invite_employee('9bdba22f-c418-52f7-9c88-85c794f2cee8', 'nekdo.drug@bigdeal.test');

SELECT test_helpers.remember('inv_expired', token)
FROM invite_employee('9bdba22f-c418-52f7-9c88-85c794f2cee8', 'kupec@bigdeal.test');

RESET ROLE;
UPDATE business_invitations
SET created_at = NOW() - INTERVAL '8 days',
    expires_at = NOW() - INTERVAL '1 day'
WHERE email = 'kupec@bigdeal.test'
  AND status = 'PENDING';

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT throws_ok(
    format('SELECT accept_invitation(%L)', test_helpers.recall('inv_other')),
    'P0001', 'INVITATION_EMAIL_MISMATCH',
    'Povabila za drug e-poštni naslov ni mogoče sprejeti'
);

SELECT throws_ok(
    format('SELECT accept_invitation(%L)', test_helpers.recall('inv_expired')),
    'P0001', 'INVITATION_EXPIRED',
    'Poteklega povabila ni mogoče sprejeti'
);

RESET ROLE;
SELECT test_helpers.remember('employee_id', id::TEXT)
FROM auth.users WHERE email = 'zaposleni@bigdeal.test';
SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT lives_ok(
    format('SELECT revoke_member(%L, %L)', '9bdba22f-c418-52f7-9c88-85c794f2cee8', test_helpers.recall('employee_id')),
    'Lastnik odvzame dostop zaposlenemu'
);

RESET ROLE;
SELECT test_helpers.authenticate_as('zaposleni@bigdeal.test');

SELECT is(
    (SELECT COUNT(*) FROM get_my_businesses()),
    0::BIGINT,
    'Zaposleni po odvzemu dostopa ni več član podjetja'
);

SELECT throws_ok(
    $$SELECT * FROM get_business_reservations('9bdba22f-c418-52f7-9c88-85c794f2cee8')$$,
    'P0001', 'FORBIDDEN',
    'Odstranjeni zaposleni ne vidi več rezervacij podjetja'
);


-- 7. Lastni profil, obvestila in interesi

RESET ROLE;
SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT lives_ok(
    $$UPDATE profiles SET first_name = 'Anja', phone = '040123456' WHERE id = auth.uid()$$,
    'Uporabnik uredi svoj profil'
);

SELECT is(
    (SELECT first_name FROM profiles WHERE id = auth.uid()),
    'Anja',
    'Sprememba profila je shranjena'
);

SELECT is(
    (SELECT COUNT(*) FROM profiles),
    1::BIGINT,
    'Uporabnik vidi samo svoj profil'
);

UPDATE profiles SET first_name = 'Vdor' WHERE id <> auth.uid();

RESET ROLE;

SELECT is(
    (SELECT COUNT(*) FROM profiles WHERE first_name = 'Vdor'),
    0::BIGINT,
    'Uporabnik ne more spremeniti tujega profila'
);

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT lives_ok(
    $$UPDATE notifications SET read_at = NOW() WHERE user_id = auth.uid()$$,
    'Uporabnik označi obvestila kot prebrana'
);

SELECT is(
    (SELECT COUNT(*) FROM notifications WHERE read_at IS NULL),
    0::BIGINT,
    'Vsa obvestila so označena kot prebrana'
);

SELECT throws_ok(
    $$UPDATE notifications SET title = 'Ponaredek'$$,
    '42501', NULL,
    'Vsebine obvestila ni mogoče spremeniti'
);

SELECT lives_ok(
    $$INSERT INTO user_interests (user_id, category_id)
      SELECT auth.uid(), id FROM categories WHERE slug = 'fashion'$$,
    'Uporabnik doda interes'
);

SELECT throws_ok(
    $$INSERT INTO user_interests (user_id, category_id)
      SELECT gen_random_uuid(), id FROM categories WHERE slug = 'sports'$$,
    '42501', NULL,
    'Interesa ni mogoče dodati drugemu uporabniku'
);

SELECT is(
    (SELECT COUNT(*) FROM user_interests),
    1::BIGINT,
    'Uporabnik vidi svoj interes'
);


-- 8. Zemljevid s filtrom

RESET ROLE;
SET LOCAL ROLE anon;

SELECT ok(
    (
        SELECT COUNT(*) > 0
        FROM get_map_locations(46.0511, 14.5062, 200000, 'fashion')
    )
    AND (
        SELECT COUNT(*) FROM get_map_locations(46.0511, 14.5062, 200000, 'fashion')
    ) < (
        SELECT COUNT(*) FROM get_map_locations(46.0511, 14.5062, 200000)
    ),
    'Filter kategorije na zemljevidu zmanjša število poslovalnic'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
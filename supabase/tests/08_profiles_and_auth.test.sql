-- ============================================================
-- BigDeal testi: uporabniški profil in podatki ob registraciji
-- Pokriva: datum rojstva, ime in priimek ob registraciji z e-pošto
-- ali Googlom, urejanje lastnega profila in profilne fotografije.
-- Testi uporabljajo demo podatke iz supabase/seed.sql.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(32);

-- Pomožne funkcije obstajajo samo med testom (ROLLBACK jih odstrani).
CREATE SCHEMA test_helpers;
GRANT USAGE ON SCHEMA test_helpers TO anon, authenticated;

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

-- Nov uporabnik, kot ga ustvari Supabase Auth ob registraciji.
CREATE FUNCTION test_helpers.create_auth_user(
    p_id UUID,
    p_email TEXT,
    p_metadata JSONB
)
RETURNS VOID
LANGUAGE sql
AS $$
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, raw_app_meta_data,
        raw_user_meta_data, created_at, updated_at
    )
    VALUES (
        '00000000-0000-0000-0000-000000000000', p_id, 'authenticated',
        'authenticated', p_email, '{"provider": "email", "providers": ["email"]}',
        p_metadata, now(), now()
    );
$$;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test_helpers TO anon, authenticated;


-- ------------------------------------------------------------
-- 1. Struktura in pravice
-- ------------------------------------------------------------

SELECT has_column('public', 'profiles', 'birth_date', 'Profil ima datum rojstva');

SELECT col_type_is('public', 'profiles', 'birth_date', 'date', 'Datum rojstva je tipa DATE');

SELECT ok(
    has_column_privilege('authenticated', 'public.profiles', 'birth_date', 'UPDATE')
    AND has_column_privilege('authenticated', 'public.profiles', 'first_name', 'UPDATE')
    AND has_column_privilege('authenticated', 'public.profiles', 'last_name', 'UPDATE')
    AND has_column_privilege('authenticated', 'public.profiles', 'avatar_path', 'UPDATE'),
    'Prijavljen uporabnik sme urejati ime, priimek, datum rojstva in fotografijo'
);

SELECT ok(
    NOT has_column_privilege('authenticated', 'public.profiles', 'id', 'UPDATE')
    AND NOT has_column_privilege('authenticated', 'public.profiles', 'created_at', 'UPDATE'),
    'ID in datuma ustvarjanja ni mogoče spremeniti'
);

SELECT ok(
    NOT has_table_privilege('authenticated', 'public.profiles', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'public.profiles', 'DELETE'),
    'Profilov ni mogoče ustvarjati ali brisati neposredno'
);

SELECT ok(
    NOT has_function_privilege('authenticated', 'public.validate_profile()', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.validate_profile()', 'EXECUTE'),
    'Funkcija za preverjanje profila ni javno dostopna'
);


-- ------------------------------------------------------------
-- 2. Profil ob registraciji
-- ------------------------------------------------------------

SELECT test_helpers.create_auth_user(
    '10000000-0000-0000-0000-000000000001',
    'nova@bigdeal.test',
    '{"first_name": "  Nina ", "last_name": "Kranjc", "birth_date": "2001-05-17"}'
);

SELECT results_eq(
    $$SELECT first_name, last_name, birth_date FROM profiles
      WHERE id = '10000000-0000-0000-0000-000000000001'$$,
    $$VALUES ('Nina'::TEXT, 'Kranjc'::TEXT, DATE '2001-05-17')$$,
    'Registracija z e-pošto shrani očiščeno ime, priimek in datum rojstva'
);

SELECT test_helpers.create_auth_user(
    '10000000-0000-0000-0000-000000000002',
    'google@bigdeal.test',
    '{"given_name": "Tilen", "family_name": "Mlakar", "full_name": "Tilen Mlakar"}'
);

SELECT results_eq(
    $$SELECT first_name, last_name FROM profiles
      WHERE id = '10000000-0000-0000-0000-000000000002'$$,
    $$VALUES ('Tilen'::TEXT, 'Mlakar'::TEXT)$$,
    'Prijava z Googlom vzame ime in priimek iz given_name in family_name'
);

SELECT test_helpers.create_auth_user(
    '10000000-0000-0000-0000-000000000003',
    'polno-ime@bigdeal.test',
    '{"full_name": "Eva Marija Zupančič"}'
);

SELECT results_eq(
    $$SELECT first_name, last_name FROM profiles
      WHERE id = '10000000-0000-0000-0000-000000000003'$$,
    $$VALUES ('Eva'::TEXT, 'Marija Zupančič'::TEXT)$$,
    'Iz polnega imena prva beseda postane ime, ostalo priimek'
);

SELECT lives_ok(
    $$SELECT test_helpers.create_auth_user(
        '10000000-0000-0000-0000-000000000004',
        'napacen-datum@bigdeal.test',
        '{"first_name": "Jan", "birth_date": "ni-datum"}'
    )$$,
    'Neveljaven datum rojstva ne prepreči registracije'
);

SELECT is(
    (SELECT birth_date FROM profiles WHERE id = '10000000-0000-0000-0000-000000000004'),
    NULL,
    'Neveljaven datum rojstva se ne shrani'
);

SELECT test_helpers.create_auth_user(
    '10000000-0000-0000-0000-000000000005',
    'prihodnost@bigdeal.test',
    jsonb_build_object('first_name', 'Lan', 'birth_date', (current_date + 1)::TEXT)
);

SELECT is(
    (SELECT birth_date FROM profiles WHERE id = '10000000-0000-0000-0000-000000000005'),
    NULL,
    'Datum rojstva v prihodnosti se ob registraciji ne shrani'
);

SELECT test_helpers.create_auth_user(
    '10000000-0000-0000-0000-000000000006',
    'dolgo-ime@bigdeal.test',
    jsonb_build_object('first_name', repeat('a', 150), 'last_name', repeat('b', 150))
);

SELECT results_eq(
    $$SELECT char_length(first_name), char_length(last_name) FROM profiles
      WHERE id = '10000000-0000-0000-0000-000000000006'$$,
    $$VALUES (100, 100)$$,
    'Predolgo ime in priimek se ob registraciji skrajšata na 100 znakov'
);

SELECT test_helpers.create_auth_user(
    '10000000-0000-0000-0000-000000000007',
    'brez-podatkov@bigdeal.test',
    NULL
);

SELECT results_eq(
    $$SELECT first_name, last_name, birth_date FROM profiles
      WHERE id = '10000000-0000-0000-0000-000000000007'$$,
    $$VALUES (''::TEXT, ''::TEXT, NULL::DATE)$$,
    'Brez podatkov ob registraciji nastane prazen profil'
);


-- ------------------------------------------------------------
-- 3. Urejanje lastnega profila (kupec@bigdeal.test)
-- ------------------------------------------------------------

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT is(
    (SELECT COUNT(*)::INT FROM profiles),
    1,
    'Uporabnik vidi samo svoj profil'
);

SELECT lives_ok(
    $$UPDATE profiles
      SET first_name = '  Ana Marija ', last_name = ' Novak  ', birth_date = DATE '1998-03-04'
      WHERE id = auth.uid()$$,
    'Uporabnik posodobi ime, priimek in datum rojstva'
);

SELECT results_eq(
    $$SELECT first_name, last_name, birth_date FROM profiles WHERE id = auth.uid()$$,
    $$VALUES ('Ana Marija'::TEXT, 'Novak'::TEXT, DATE '1998-03-04')$$,
    'Ime in priimek se shranita brez odvečnih presledkov'
);

SELECT throws_ok(
    $$UPDATE profiles SET birth_date = current_date + 1 WHERE id = auth.uid()$$,
    'P0001',
    'INVALID_BIRTH_DATE',
    'Datum rojstva v prihodnosti je zavrnjen'
);

SELECT lives_ok(
    $$UPDATE profiles SET birth_date = current_date WHERE id = auth.uid()$$,
    'Današnji datum je še dovoljen'
);

SELECT throws_ok(
    $$UPDATE profiles SET birth_date = DATE '1899-12-31' WHERE id = auth.uid()$$,
    '23514',
    NULL,
    'Datum rojstva pred letom 1900 je zavrnjen'
);

SELECT throws_ok(
    $$UPDATE profiles SET first_name = repeat('x', 101) WHERE id = auth.uid()$$,
    '23514',
    NULL,
    'Ime, daljše od 100 znakov, je zavrnjeno'
);

SELECT lives_ok(
    $$UPDATE profiles SET birth_date = NULL WHERE id = auth.uid()$$,
    'Datum rojstva lahko uporabnik odstrani'
);

SELECT throws_ok(
    $$UPDATE profiles SET id = gen_random_uuid() WHERE id = auth.uid()$$,
    '42501',
    NULL,
    'ID profila ni mogoče spremeniti'
);

UPDATE profiles SET first_name = 'Vdor', birth_date = DATE '2000-01-01'
WHERE id <> auth.uid();

RESET ROLE;

SELECT is(
    (SELECT COUNT(*)::INT FROM profiles WHERE first_name = 'Vdor'),
    0,
    'Tujih profilov ni mogoče urejati'
);

SELECT isnt(
    (SELECT updated_at FROM profiles
      WHERE id = (SELECT id FROM auth.users WHERE email = 'kupec@bigdeal.test')),
    NULL,
    'Ob urejanju se posodobi čas spremembe'
);


-- ------------------------------------------------------------
-- 4. Gost
-- ------------------------------------------------------------

SET LOCAL ROLE anon;

SELECT throws_ok(
    $$SELECT * FROM profiles$$,
    '42501',
    NULL,
    'Gost ne more brati profilov'
);

SELECT throws_ok(
    $$UPDATE profiles SET first_name = 'Gost'$$,
    '42501',
    NULL,
    'Gost ne more urejati profilov'
);

RESET ROLE;


-- ------------------------------------------------------------
-- 5. Profilna fotografija (Storage: profile-avatars/{user_id}/...)
-- ------------------------------------------------------------

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT lives_ok(
    $$INSERT INTO storage.objects (bucket_id, name)
      VALUES ('profile-avatars', auth.uid()::TEXT || '/avatar.jpg')$$,
    'Uporabnik naloži fotografijo v svojo mapo'
);

SELECT throws_ok(
    $$INSERT INTO storage.objects (bucket_id, name)
      VALUES ('profile-avatars', gen_random_uuid()::TEXT || '/avatar.jpg')$$,
    '42501',
    NULL,
    'Uporabnik ne more naložiti fotografije v tujo mapo'
);

SELECT is(
    (SELECT COUNT(*)::INT FROM storage.objects WHERE bucket_id = 'profile-avatars'),
    1,
    'Uporabnik vidi samo svoje profilne fotografije'
);

SELECT lives_ok(
    $$UPDATE profiles SET avatar_path = auth.uid()::TEXT || '/avatar.jpg' WHERE id = auth.uid()$$,
    'Uporabnik poveže fotografijo s profilom'
);

RESET ROLE;

-- Drug uporabnik fotografije prvega ne vidi. Brisanje prek SQL v Supabase
-- blokira že Storage (storage.protect_delete), zato preverimo vidnost.
-- ID kupca shranimo prej, ker prijavljen uporabnik tabele auth.users ne bere.
SELECT set_config(
    'test.kupec_id',
    (SELECT id::TEXT FROM auth.users WHERE email = 'kupec@bigdeal.test'),
    TRUE
);

SELECT test_helpers.authenticate_as('ponudnik@bigdeal.test');

SELECT is(
    (SELECT COUNT(*)::INT FROM storage.objects
      WHERE bucket_id = 'profile-avatars'
        AND name LIKE current_setting('test.kupec_id') || '/%'),
    0,
    'Drug uporabnik tujih profilnih fotografij ne vidi'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
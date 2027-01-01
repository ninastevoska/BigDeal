-- ============================================================
-- BigDeal testi: administracija, pregled podjetij
-- Pokriva: admin_get_businesses (pravice, filtri, podatki lastnika),
-- potrditev in zavrnitev iz seznama ter obvestila lastniku.
-- Testi uporabljajo demo podatke iz supabase/seed.sql.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(14);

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

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test_helpers TO anon, authenticated;


-- ------------------------------------------------------------
-- 1. Kupec registrira podjetje, ki čaka na potrditev
-- ------------------------------------------------------------

SELECT test_helpers.authenticate_as('kupec@bigdeal.test');

SELECT set_config(
    'test.business_id',
    public.register_business(
        'Testna trgovina', 'Testna trgovina d.o.o.', '9990001000', 'SI99900010',
        'info@testna.si', 'Testna poslovalnica', 'Testna ulica 1', 'Maribor', '2000',
        46.55, 15.64
    )::TEXT,
    TRUE
);

SELECT is(
    public.is_platform_admin(),
    FALSE,
    'Kupec ni administrator'
);

SELECT throws_ok(
    $$SELECT * FROM public.admin_get_businesses()$$,
    'P0001',
    'FORBIDDEN',
    'Kupec ne vidi administracije podjetij'
);

RESET ROLE;


-- ------------------------------------------------------------
-- 2. Administrator vidi podjetja za pregled
-- ------------------------------------------------------------

SELECT test_helpers.authenticate_as('admin@bigdeal.test');

SELECT is(public.is_platform_admin(), TRUE, 'Admin je administrator');

SELECT results_eq(
    $$SELECT name, verification_status::TEXT, location_name, city, owner_first_name, owner_email
      FROM public.admin_get_businesses('PENDING')
      WHERE business_id = current_setting('test.business_id')::UUID$$,
    $$VALUES (
        'Testna trgovina'::TEXT, 'PENDING'::TEXT, 'Testna poslovalnica'::TEXT,
        'Maribor'::TEXT, 'Ana'::TEXT, 'kupec@bigdeal.test'::TEXT
    )$$,
    'Čakajoče podjetje ima poslovalnico in lastnika z e-pošto'
);

SELECT ok(
    NOT EXISTS (
        SELECT 1 FROM public.admin_get_businesses('PENDING')
        WHERE verification_status <> 'PENDING'
    ),
    'Filter PENDING vrne samo čakajoča podjetja'
);

SELECT is(
    (SELECT COUNT(*)::INT FROM public.admin_get_businesses()),
    (SELECT COUNT(*)::INT FROM public.businesses),
    'Brez filtra admin vidi vsa podjetja'
);

SELECT is(
    (SELECT verification_status::TEXT FROM public.admin_get_businesses() LIMIT 1),
    'PENDING',
    'Čakajoča podjetja so na vrhu seznama'
);


-- ------------------------------------------------------------
-- 3. Zavrnitev in potrditev
-- ------------------------------------------------------------

SELECT throws_ok(
    $$SELECT public.admin_reject_business(current_setting('test.business_id')::UUID, '  ')$$,
    'P0001',
    'REASON_REQUIRED',
    'Zavrnitev brez razloga ni mogoča'
);

SELECT lives_ok(
    $$SELECT public.admin_reject_business(current_setting('test.business_id')::UUID, 'Manjka dokazilo')$$,
    'Admin zavrne podjetje z razlogom'
);

SELECT results_eq(
    $$SELECT verification_status::TEXT, rejection_reason
      FROM public.admin_get_businesses('REJECTED')
      WHERE business_id = current_setting('test.business_id')::UUID$$,
    $$VALUES ('REJECTED'::TEXT, 'Manjka dokazilo'::TEXT)$$,
    'Zavrnjeno podjetje je pod zavrnjenimi z razlogom'
);

SELECT lives_ok(
    $$SELECT public.admin_verify_business(current_setting('test.business_id')::UUID)$$,
    'Admin potrdi podjetje'
);

SELECT results_eq(
    $$SELECT verification_status::TEXT, rejection_reason, verified_at IS NOT NULL
      FROM public.admin_get_businesses('VERIFIED')
      WHERE business_id = current_setting('test.business_id')::UUID$$,
    $$VALUES ('VERIFIED'::TEXT, NULL::TEXT, TRUE)$$,
    'Potrjeno podjetje nima več razloga zavrnitve'
);

RESET ROLE;

SELECT ok(
    EXISTS (
        SELECT 1 FROM public.notifications AS n
        JOIN auth.users AS u ON u.id = n.user_id
        WHERE u.email = 'kupec@bigdeal.test'
          AND n.type = 'BUSINESS_VERIFIED'
    ),
    'Lastnik dobi obvestilo o potrditvi'
);


-- ------------------------------------------------------------
-- 4. Gost
-- ------------------------------------------------------------

SET LOCAL ROLE anon;

SELECT throws_ok(
    $$SELECT * FROM public.admin_get_businesses()$$,
    '42501',
    NULL,
    'Gost ne more klicati administracije'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;

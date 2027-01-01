-- ============================================================
-- BigDeal testi: varnostne nastavitve sheme
-- Zagon: npx supabase test db
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(12);


-- 1. Row Level Security

SELECT is(
    ARRAY(
        SELECT tablename::TEXT
        FROM pg_tables
        WHERE schemaname = 'public'
          AND NOT rowsecurity
        ORDER BY 1
    ),
    ARRAY[]::TEXT[],
    'RLS je vklopljen na vseh tabelah v shemi public'
);


-- 2. Notranje funkcije niso dostopne prek API-ja

SELECT is(
    ARRAY(
        SELECT p.proname::TEXT
        FROM pg_proc AS p
        JOIN pg_namespace AS n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname = ANY (ARRAY[
              'require_user', 'require_business_permission', 'require_business_owner',
              'require_platform_admin', 'write_audit_log', 'create_notification',
              'notify_business_members', 'assert_can_grant_permissions', 'make_point',
              'hash_token', 'raise_api_error', 'expire_overdue_reservations',
              'issue_reservation_token', 'generate_reservation_code', 'release_reservation',
              'handle_new_user', 'set_updated_at', 'validate_profile'
          ])
          AND (
              has_function_privilege('anon', p.oid, 'EXECUTE')
              OR has_function_privilege('authenticated', p.oid, 'EXECUTE')
          )
        ORDER BY 1
    ),
    ARRAY[]::TEXT[],
    'Notranjih pomožnih funkcij ne moreta klicati anon in authenticated'
);


-- 3. Funkcije za prijavljene uporabnike niso dostopne gostom

SELECT is(
    ARRAY(
        SELECT DISTINCT p.proname::TEXT
        FROM pg_proc AS p
        JOIN pg_namespace AS n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname = ANY (ARRAY[
              'register_business', 'get_my_businesses', 'update_business',
              'update_business_location', 'set_opening_hours', 'invite_employee',
              'accept_invitation', 'revoke_invitation', 'list_business_members',
              'update_member_permissions', 'revoke_member', 'admin_verify_business',
              'admin_reject_business', 'admin_archive_offer', 'create_offer', 'update_offer',
              'set_offer_status', 'set_offer_inventory', 'add_pickup_slot',
              'deactivate_pickup_slot', 'create_reservation', 'get_reservation_qr',
              'cancel_reservation', 'provider_cancel_reservation', 'get_my_reservations',
              'get_business_reservations', 'verify_pickup', 'confirm_pickup',
              'get_business_statistics', 'get_saved_offers', 'admin_get_businesses'
          ])
          AND has_function_privilege('anon', p.oid, 'EXECUTE')
        ORDER BY 1
    ),
    ARRAY[]::TEXT[],
    'Gost (anon) ne more klicati funkcij, ki zahtevajo prijavo'
);

SELECT ok(
    has_function_privilege('authenticated', 'public.create_reservation(uuid, uuid, integer, uuid)', 'EXECUTE'),
    'Prijavljen uporabnik lahko kliče create_reservation'
);


-- 4. Javne funkcije so dostopne gostom

SELECT ok(
    has_function_privilege(
        'anon',
        'public.search_offers(text, public.offer_type, text, double precision, double precision, integer, uuid, integer, integer)',
        'EXECUTE'
    ),
    'Gost lahko kliče search_offers'
);

SELECT ok(
    has_function_privilege(
        'anon',
        'public.get_map_locations(double precision, double precision, integer, text, public.offer_type)',
        'EXECUTE'
    ),
    'Gost lahko kliče get_map_locations'
);


-- 5. Občutljive tabele

SELECT ok(
    NOT has_table_privilege('authenticated', 'public.reservation_tokens', 'SELECT')
    AND NOT has_table_privilege('anon', 'public.reservation_tokens', 'SELECT'),
    'Prevzemni žetoni niso berljivi prek API-ja'
);

SELECT ok(
    NOT has_table_privilege('authenticated', 'public.audit_logs', 'SELECT')
    AND NOT has_table_privilege('authenticated', 'public.audit_logs', 'INSERT'),
    'Zgodovina dejanj ni dostopna prek API-ja'
);

SELECT ok(
    NOT has_column_privilege('authenticated', 'public.business_invitations', 'token_hash', 'SELECT'),
    'Zgoščena vrednost žetona povabila ni berljiva'
);

SELECT ok(
    NOT has_table_privilege('authenticated', 'public.reservations', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'public.offer_inventory', 'UPDATE'),
    'Rezervacij in zaloge ni mogoče spreminjati neposredno'
);


-- 6. Funkcije SECURITY DEFINER imajo nastavljen search_path

SELECT is(
    ARRAY(
        SELECT p.proname::TEXT
        FROM pg_proc AS p
        JOIN pg_namespace AS n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.prosecdef
          AND NOT EXISTS (
              SELECT 1
              FROM unnest(COALESCE(p.proconfig, ARRAY[]::TEXT[])) AS c
              WHERE c LIKE 'search_path=%'
          )
        ORDER BY 1
    ),
    ARRAY[]::TEXT[],
    'Vse funkcije SECURITY DEFINER imajo nastavljen search_path'
);


-- 7. Politike za Storage

SELECT is(
    (
        SELECT COUNT(*)
        FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename = 'objects'
          AND policyname IN (
              'offer_images_select_all', 'offer_images_insert_member',
              'offer_images_update_member', 'offer_images_delete_member',
              'business_logos_select_all', 'business_logos_insert_owner',
              'business_logos_update_owner', 'business_logos_delete_owner',
              'profile_avatars_select_own', 'profile_avatars_insert_own',
              'profile_avatars_update_own', 'profile_avatars_delete_own'
          )
    ),
    12::BIGINT,
    'Vseh 12 politik za Storage obstaja'
);

SELECT * FROM finish();

ROLLBACK;
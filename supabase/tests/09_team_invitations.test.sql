-- ============================================================
-- BigDeal testi: poslovna povabila znotraj aplikacije
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(18);


-- 1. Pomozne funkcije

CREATE SCHEMA test_helpers;

GRANT USAGE ON SCHEMA test_helpers TO authenticated;

CREATE FUNCTION test_helpers.authenticate_as(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM set_config(
        'request.jwt.claims',
        json_build_object(
            'sub', p_user_id,
            'role', 'authenticated'
        )::TEXT,
        TRUE
    );

    EXECUTE 'SET LOCAL ROLE authenticated';
END;
$$;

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

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test_helpers
TO authenticated;


-- 2. Testni uporabniki
--
-- Ustvarimo locena uporabnika, da testi niso odvisni
-- od rocno ustvarjenih povabil v lokalni bazi.

INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
)
VALUES
(
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'team-test@bigdeal.test',
    NOW(),
    '{"provider": "email", "providers": ["email"]}',
    '{"first_name": "TestnaEkipa", "last_name": "Novak"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
),
(
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'team-other@bigdeal.test',
    NOW(),
    '{"provider": "email", "providers": ["email"]}',
    '{"first_name": "Drugi", "last_name": "Uporabnik"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
);


-- 3. Dostop anonimnih uporabnikov

SELECT ok(
    NOT has_function_privilege(
        'anon',
        'public.search_invitable_users(uuid,text)',
        'EXECUTE'
    )
    AND NOT has_function_privilege(
        'anon',
        'public.invite_team_member(uuid,uuid,boolean,boolean,boolean,boolean,boolean,boolean)',
        'EXECUTE'
    )
    AND NOT has_function_privilege(
        'anon',
        'public.get_my_team_invitations()',
        'EXECUTE'
    )
    AND NOT has_function_privilege(
        'anon',
        'public.respond_to_team_invitation(uuid,boolean)',
        'EXECUTE'
    ),
    'Gost ne more uporabljati funkcij za poslovna povabila'
);


-- 4. Iskanje uporabnikov kot lastnik Pekarne Zlato Zrno

SELECT test_helpers.authenticate_as(
    '4687e42d-be7e-542d-8337-49e091529224'
);

SELECT is(
    (
        SELECT COUNT(*)
        FROM search_invitable_users(
            '9bdba22f-c418-52f7-9c88-85c794f2cee8',
            'TestnaEkipa'
        )
    ),
    0::BIGINT,
    'Uporabnik brez soglasja ni viden pri iskanju po imenu'
);

SELECT is(
    (
        SELECT user_id
        FROM search_invitable_users(
            '9bdba22f-c418-52f7-9c88-85c794f2cee8',
            'team-test@bigdeal.test'
        )
    ),
    '10000000-0000-4000-8000-000000000001'::UUID,
    'Uporabnika lahko najdemo po celotnem e-postnem naslovu'
);

SELECT throws_ok(
    $$
        SELECT invite_team_member(
            '9bdba22f-c418-52f7-9c88-85c794f2cee8',
            '4687e42d-be7e-542d-8337-49e091529224'
        )
    $$,
    'P0001',
    'CANNOT_INVITE_SELF',
    'Lastnik ne more povabiti samega sebe'
);


-- 5. Uporabnik omogoci iskanje po imenu

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '10000000-0000-4000-8000-000000000001'
);

UPDATE profiles
SET allow_team_search = TRUE
WHERE id = auth.uid();

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '4687e42d-be7e-542d-8337-49e091529224'
);

SELECT is(
    (
        SELECT user_id
        FROM search_invitable_users(
            '9bdba22f-c418-52f7-9c88-85c794f2cee8',
            'TestnaEkipa'
        )
    ),
    '10000000-0000-4000-8000-000000000001'::UUID,
    'Uporabnika s soglasjem lahko najdemo po imenu'
);


-- 6. Lastnik ustvari povabilo

SELECT test_helpers.remember(
    'invitation_id',
    invite_team_member(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '10000000-0000-4000-8000-000000000001',
        p_can_confirm_pickups => TRUE
    )::TEXT
);

SELECT is(
    (
        SELECT status::TEXT
        FROM business_invitations
        WHERE id = test_helpers.recall('invitation_id')::UUID
    ),
    'PENDING',
    'Novo povabilo ima status PENDING'
);


-- 7. Drug uporabnik nima dostopa do povabila ali ekipe

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '10000000-0000-4000-8000-000000000002'
);

SELECT throws_ok(
    $$
        SELECT * FROM search_invitable_users(
            '9bdba22f-c418-52f7-9c88-85c794f2cee8',
            'TestnaEkipa'
        )
    $$,
    'P0001',
    'FORBIDDEN',
    'Uporabnik brez pravic ne more iskati zaposlenih'
);

SELECT throws_ok(
    $$
        SELECT invite_team_member(
            '9bdba22f-c418-52f7-9c88-85c794f2cee8',
            '10000000-0000-4000-8000-000000000001'
        )
    $$,
    'P0001',
    'FORBIDDEN',
    'Uporabnik brez pravic ne more posiljati povabil'
);

SELECT is(
    (
        SELECT COUNT(*)
        FROM get_my_team_invitations()
    ),
    0::BIGINT,
    'Uporabnik ne vidi tujih povabil'
);

SELECT throws_ok(
    format(
        'SELECT respond_to_team_invitation(%L, TRUE)',
        test_helpers.recall('invitation_id')
    ),
    'P0001',
    'INVITATION_NOT_FOUND',
    'Uporabnik ne more sprejeti tujega povabila'
);


-- 8. Prejemnik vidi povabilo in obvestilo

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '10000000-0000-4000-8000-000000000001'
);

SELECT is(
    (
        SELECT status::TEXT
        FROM get_my_team_invitations()
        WHERE invitation_id =
            test_helpers.recall('invitation_id')::UUID
    ),
    'PENDING',
    'Prejemnik vidi svoje aktivno povabilo'
);

SELECT ok(
    EXISTS (
        SELECT 1
        FROM notifications
        WHERE type = 'INVITATION_RECEIVED'
          AND metadata ->> 'invitation_id' =
              test_helpers.recall('invitation_id')
    ),
    'Prejemnik prejme obvestilo s povezavo do povabila'
);


-- 9. Zavrnitev povabila

SELECT is(
    respond_to_team_invitation(
        test_helpers.recall('invitation_id')::UUID,
        FALSE
    ),
    '9bdba22f-c418-52f7-9c88-85c794f2cee8'::UUID,
    'Uporabnik lahko zavrne povabilo'
);

SELECT is(
    (
        SELECT status::TEXT
        FROM get_my_team_invitations()
        WHERE invitation_id =
            test_helpers.recall('invitation_id')::UUID
    ),
    'DECLINED',
    'Zavrnjeno povabilo dobi status DECLINED'
);

SELECT is(
    (
        SELECT COUNT(*)
        FROM business_members
        WHERE user_id = auth.uid()
          AND business_id =
              '9bdba22f-c418-52f7-9c88-85c794f2cee8'
          AND is_active
    ),
    0::BIGINT,
    'Zavrnitev povabila ne ustvari poslovnega clanstva'
);


-- 10. Lastnik ponovno povabi uporabnika

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '4687e42d-be7e-542d-8337-49e091529224'
);

SELECT test_helpers.remember(
    'second_invitation_id',
    invite_team_member(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '10000000-0000-4000-8000-000000000001',
        p_can_manage_offers => FALSE,
        p_can_manage_reservations => FALSE,
        p_can_confirm_pickups => TRUE,
        p_can_view_statistics => FALSE,
        p_can_manage_team => FALSE,
        p_can_view_audit_logs => FALSE
    )::TEXT
);


-- 11. Sprejetje povabila

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '10000000-0000-4000-8000-000000000001'
);

SELECT is(
    respond_to_team_invitation(
        test_helpers.recall('second_invitation_id')::UUID,
        TRUE
    ),
    '9bdba22f-c418-52f7-9c88-85c794f2cee8'::UUID,
    'Uporabnik lahko sprejme novo povabilo'
);

SELECT ok(
    EXISTS (
        SELECT 1
        FROM business_members AS m
        WHERE m.business_id =
            '9bdba22f-c418-52f7-9c88-85c794f2cee8'
          AND m.user_id = auth.uid()
          AND m.role = 'EMPLOYEE'
          AND m.is_active
          AND m.can_confirm_pickups
          AND NOT m.can_manage_offers
          AND NOT m.can_manage_reservations
          AND NOT m.can_view_statistics
          AND NOT m.can_manage_team
          AND NOT m.can_view_audit_logs
    ),
    'Sprejem ustvari aktivno clanstvo z ustreznimi pooblastili'
);

SELECT throws_ok(
    format(
        'SELECT respond_to_team_invitation(%L, TRUE)',
        test_helpers.recall('second_invitation_id')
    ),
    'P0001',
    'INVITATION_NOT_PENDING',
    'Isto povabilo ni mogoce sprejeti dvakrat'
);


-- Zakljucek testov

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
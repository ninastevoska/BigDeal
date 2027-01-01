-- BigDeal: varnost upravljanja ekipe (#55)

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(18);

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

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test_helpers
TO authenticated;


-- 1. Priprava neodvisnih testnih uporabnikov.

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
SELECT
    '00000000-0000-0000-0000-000000000000'::UUID,
    u.id,
    'authenticated',
    'authenticated',
    u.email,
    NOW(),
    '{"provider":"email","providers":["email"]}'::JSONB,
    jsonb_build_object(
        'first_name', u.first_name,
        'last_name', 'SecurityTest'
    ),
    NOW(), NOW(), '', '', '', ''
FROM (
    VALUES
        (
            '20000000-0000-4000-8000-000000000001'::UUID,
            'security-manager@bigdeal.test',
            'Manager'
        ),
        (
            '20000000-0000-4000-8000-000000000002'::UUID,
            'security-superior@bigdeal.test',
            'Superior'
        ),
        (
            '20000000-0000-4000-8000-000000000003'::UUID,
            'security-recipient@bigdeal.test',
            'Recipient'
        ),
        (
            '20000000-0000-4000-8000-000000000004'::UUID,
            'security-employee@bigdeal.test',
            'Employee'
        )
) AS u(id, email, first_name);


-- Manager: upravljanje ekipe in potrjevanje prevzemov.
-- Superior: dodatno pooblastilo za poslovno statistiko.
-- Employee: samo potrjevanje prevzemov.

INSERT INTO public.business_members (
    business_id,
    user_id,
    role,
    can_manage_team,
    can_confirm_pickups,
    can_view_statistics
)
VALUES
(
    '9bdba22f-c418-52f7-9c88-85c794f2cee8',
    '20000000-0000-4000-8000-000000000001',
    'EMPLOYEE', TRUE, TRUE, FALSE
),
(
    '9bdba22f-c418-52f7-9c88-85c794f2cee8',
    '20000000-0000-4000-8000-000000000002',
    'EMPLOYEE', FALSE, TRUE, TRUE
),
(
    '9bdba22f-c418-52f7-9c88-85c794f2cee8',
    '20000000-0000-4000-8000-000000000004',
    'EMPLOYEE', FALSE, TRUE, FALSE
);

UPDATE public.profiles
SET
    avatar_path = id::TEXT || '/test.jpg',
    allow_team_search = FALSE
WHERE id IN (
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000004'
);


-- 2. Interna funkcija ni javno dostopna.

SELECT ok(
    NOT has_function_privilege(
        'authenticated',
        'public.require_manageable_team_member(uuid,uuid)',
        'EXECUTE'
    ),
    'Interna varnostna funkcija ni dostopna uporabnikom'
);


-- 3. Lastnik ustvari povabilo z višjimi pooblastili.

SELECT test_helpers.authenticate_as(
    '4687e42d-be7e-542d-8337-49e091529224'
);

SELECT
    set_config(
        'test.security_invitation_id',
        invitation_id::TEXT,
        TRUE
    ),
    set_config(
        'test.security_invitation_token',
        token,
        TRUE
    )
FROM public.invite_employee(
    '9bdba22f-c418-52f7-9c88-85c794f2cee8',
    'security-recipient@bigdeal.test',
    p_can_view_statistics => TRUE
);


-- 4. Poskusi nepooblaščenega upravljanja ekipe.

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '20000000-0000-4000-8000-000000000001'
);

SELECT throws_ok(
    $$SELECT public.update_member_permissions(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        auth.uid(),
        TRUE, TRUE, TRUE, TRUE, TRUE, TRUE
    )$$,
    'P0001', 'CANNOT_MODIFY_SELF',
    'Zaposleni ne more spreminjati lastnih pooblastil'
);

SELECT throws_ok(
    $$SELECT public.revoke_member(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        auth.uid()
    )$$,
    'P0001', 'CANNOT_MODIFY_SELF',
    'Zaposleni ne more sam sebi odvzeti dostopa'
);

SELECT throws_ok(
    $$SELECT public.update_member_permissions(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '20000000-0000-4000-8000-000000000002',
        FALSE, FALSE, TRUE, FALSE, FALSE, FALSE
    )$$,
    'P0001', 'PERMISSION_ESCALATION',
    'Zaposleni ne more urejati člana z višjimi pooblastili'
);

SELECT throws_ok(
    $$SELECT public.revoke_member(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '20000000-0000-4000-8000-000000000002'
    )$$,
    'P0001', 'PERMISSION_ESCALATION',
    'Zaposleni ne more odvzeti dostopa članu z višjimi pooblastili'
);

SELECT throws_ok(
    $$SELECT public.revoke_member(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '4687e42d-be7e-542d-8337-49e091529224'
    )$$,
    'P0001', 'CANNOT_MODIFY_OWNER',
    'Zaposleni ne more odvzeti dostopa lastniku'
);

SELECT throws_ok(
    $$SELECT public.update_member_permissions(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '20000000-0000-4000-8000-000000000004',
        FALSE, FALSE, TRUE, TRUE, FALSE, FALSE
    )$$,
    'P0001', 'PERMISSION_ESCALATION',
    'Zaposleni ne more dodeliti pooblastila, ki ga nima'
);

SELECT lives_ok(
    $$SELECT public.update_member_permissions(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '20000000-0000-4000-8000-000000000004',
        FALSE, FALSE, TRUE, FALSE, FALSE, FALSE
    )$$,
    'Zaposleni lahko ureja člana z ustreznimi pooblastili'
);


-- 5. Varnost poslovnih povabil.

SELECT throws_ok(
    $$SELECT public.revoke_invitation(
        current_setting('test.security_invitation_id')::UUID
    )$$,
    'P0001', 'PERMISSION_ESCALATION',
    'Zaposleni ne more preklicati povabila z višjimi pooblastili'
);

SELECT throws_ok(
    $$SELECT * FROM public.invite_employee(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        'security-recipient@bigdeal.test'
    )$$,
    'P0001', 'PERMISSION_ESCALATION',
    'Zaposleni ne more nadomestiti povabila z višjimi pooblastili'
);


-- 6. Zasebnost profilnih fotografij.

SELECT ok(
    public.can_read_team_avatar(
        '20000000-0000-4000-8000-000000000002/test.jpg'
    ),
    'Pooblaščeni član vidi fotografijo aktivnega člana ekipe'
);

SELECT lives_ok(
    $$SELECT public.revoke_member(
        '9bdba22f-c418-52f7-9c88-85c794f2cee8',
        '20000000-0000-4000-8000-000000000004'
    )$$,
    'Zaposleni lahko odvzame dostop članu z ustreznimi pooblastili'
);

SELECT ok(
    NOT public.can_read_team_avatar(
        '20000000-0000-4000-8000-000000000004/test.jpg'
    ),
    'Fotografija nekdanjega člana brez soglasja ni dostopna'
);

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '20000000-0000-4000-8000-000000000004'
);

UPDATE public.profiles
SET allow_team_search = TRUE
WHERE id = auth.uid();

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '20000000-0000-4000-8000-000000000001'
);

SELECT ok(
    public.can_read_team_avatar(
        '20000000-0000-4000-8000-000000000004/test.jpg'
    ),
    'Fotografija je dostopna po omogočitvi iskanja'
);

SELECT ok(
    NOT public.can_read_team_avatar(
        '20000000-0000-4000-8000-000000000004/other.jpg'
    ),
    'Dostop do druge datoteke istega uporabnika ni dovoljen'
);


-- 7. Lastnik lahko prekliče povabilo.

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '4687e42d-be7e-542d-8337-49e091529224'
);

SELECT lives_ok(
    $$SELECT public.revoke_invitation(
        current_setting('test.security_invitation_id')::UUID
    )$$,
    'Lastnik lahko prekliče povabilo'
);


-- 8. Preklicanega povabila ni mogoče sprejeti niti prek žetona.

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '20000000-0000-4000-8000-000000000003'
);

SELECT throws_ok(
    $$SELECT public.accept_invitation(
        current_setting('test.security_invitation_token')
    )$$,
    'P0001', 'INVITATION_NOT_FOUND',
    'Preklicanega povabila ni mogoče sprejeti prek starega API-ja'
);

SELECT ok(
    NOT public.can_read_team_avatar(
        '20000000-0000-4000-8000-000000000002/test.jpg'
    ),
    'Uporabnik brez članstva ne vidi zasebne fotografije'
);


RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
-- BigDeal: sistem obvestil znotraj aplikacije (#72)

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(16);


-- 1. Pomozne funkcije.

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


-- 2. Priprava testnih uporabnikov.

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
    jsonb_build_object('first_name', 'NotificationTest'),
    NOW(), NOW(), '', '', '', ''
FROM (
    VALUES
        (
            '30000000-0000-4000-8000-000000000001'::UUID,
            'notification-user1@bigdeal.test'
        ),
        (
            '30000000-0000-4000-8000-000000000002'::UUID,
            'notification-user2@bigdeal.test'
        )
) AS u(id, email);


-- Prvi uporabnik: dve neprebrani in eno prebrano obvestilo.
-- Drugi uporabnik: eno neprebrano in eno prebrano obvestilo.

INSERT INTO public.notifications (
    id,
    user_id,
    type,
    title,
    body,
    created_at,
    read_at
)
VALUES
(
    '40000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'RESERVATION_CONFIRMED',
    'Rezervacija potrjena',
    'Testno obvestilo 1',
    NOW() - INTERVAL '1 day',
    NULL
),
(
    '40000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000001',
    'INVITATION_RECEIVED',
    'Poslovno povabilo',
    'Testno obvestilo 2',
    NOW() - INTERVAL '1 day',
    NULL
),
(
    '40000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000001',
    'RESERVATION_COMPLETED',
    'Prevzem potrjen',
    'Testno obvestilo 3',
    NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '1 hour'
),
(
    '40000000-0000-4000-8000-000000000004',
    '30000000-0000-4000-8000-000000000002',
    'NEW_RESERVATION',
    'Nova rezervacija',
    'Testno obvestilo 4',
    NOW() - INTERVAL '1 day',
    NULL
),
(
    '40000000-0000-4000-8000-000000000005',
    '30000000-0000-4000-8000-000000000002',
    'PERMISSIONS_CHANGED',
    'Spremenjena pooblastila',
    'Testno obvestilo 5',
    NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '1 hour'
);


-- 3. Realtime in dostop neprijavljenih uporabnikov.

SELECT ok(
    EXISTS (
        SELECT 1
        FROM pg_catalog.pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'notifications'
    ),
    'Tabela obvestil je vkljucena v Realtime publication'
);

SELECT ok(
    NOT has_function_privilege(
        'anon',
        'public.mark_notification_read(uuid)',
        'EXECUTE'
    ),
    'Gost ne more oznaciti obvestila kot prebranega'
);

SELECT ok(
    NOT has_function_privilege(
        'anon',
        'public.mark_all_notifications_read()',
        'EXECUTE'
    ),
    'Gost ne more oznaciti vseh obvestil kot prebranih'
);


-- 4. Prvi uporabnik.

SELECT test_helpers.authenticate_as(
    '30000000-0000-4000-8000-000000000001'
);

SELECT is(
    (SELECT COUNT(*)::INTEGER FROM public.notifications),
    3,
    'Uporabnik vidi samo svoja tri obvestila'
);

SELECT is(
    (
        SELECT COUNT(*)::INTEGER
        FROM public.notifications
        WHERE read_at IS NULL
    ),
    2,
    'Uporabnik ima dve neprebrani obvestili'
);

SELECT is(
    (
        SELECT COUNT(*)::INTEGER
        FROM public.notifications
        WHERE user_id =
            '30000000-0000-4000-8000-000000000002'
    ),
    0,
    'Uporabnik ne vidi tujih obvestil'
);

SELECT ok(
    NOT public.mark_notification_read(
        '40000000-0000-4000-8000-000000000004'
    ),
    'Uporabnik ne more oznaciti tujega obvestila'
);

SELECT ok(
    public.mark_notification_read(
        '40000000-0000-4000-8000-000000000001'
    ),
    'Uporabnik lahko oznaci lastno obvestilo'
);

SELECT is(
    (
        SELECT COUNT(*)::INTEGER
        FROM public.notifications
        WHERE read_at IS NULL
    ),
    1,
    'Stevilo neprebranih obvestil se zmanjsa'
);

SELECT ok(
    NOT public.mark_notification_read(
        '40000000-0000-4000-8000-000000000001'
    ),
    'Ponovno oznacevanje ne spremeni prebranega obvestila'
);

SELECT is(
    public.mark_all_notifications_read(),
    1,
    'Uporabnik oznaci preostalo neprebrano obvestilo'
);

SELECT is(
    (
        SELECT COUNT(*)::INTEGER
        FROM public.notifications
        WHERE read_at IS NULL
    ),
    0,
    'Po oznacevanju vseh obvestil ni neprebranih'
);

SELECT is(
    (
        SELECT read_at
        FROM public.notifications
        WHERE id =
            '40000000-0000-4000-8000-000000000003'
    ),
    NOW() - INTERVAL '1 hour',
    'Prvotni cas predhodno prebranega obvestila ostane enak'
);

SELECT is(
    public.mark_all_notifications_read(),
    0,
    'Ponovitev oznacevanja vseh ne spremeni nobenega obvestila'
);


-- 5. Preverjanje izolacije drugega uporabnika.

RESET ROLE;

SELECT test_helpers.authenticate_as(
    '30000000-0000-4000-8000-000000000002'
);

SELECT is(
    (
        SELECT COUNT(*)::INTEGER
        FROM public.notifications
        WHERE read_at IS NULL
    ),
    1,
    'Dejanja prvega uporabnika niso spremenila tujih obvestil'
);

SELECT is(
    public.mark_all_notifications_read(),
    1,
    'Drugi uporabnik lahko oznaci svoja obvestila'
);


RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
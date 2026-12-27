-- ============================================================
-- BigDeal testi: upravljanje fotografij ponudb
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(16);

-- Obstoječa demonstracijska ponudba pekarne.
SELECT set_config(
    'test.offer_id',
    '49f62909-b263-5bb4-9c3c-6cc096642460',
    TRUE
);

SELECT set_config(
    'test.image_prefix',
    '9bdba22f-c418-52f7-9c88-85c794f2cee8/'
    || current_setting('test.offer_id') || '/',
    TRUE
);

-- Pripravimo testne metapodatke fotografij.
-- Zapisi obstajajo samo med izvajanjem testa.
INSERT INTO storage.objects (bucket_id, name)
SELECT
    'offer-images',
    current_setting('test.image_prefix')
        || 'test-' || n || '.jpg'
FROM generate_series(1, 5) AS n
ON CONFLICT DO NOTHING;


-- 1. Dovoljenja

SELECT ok(
    NOT has_function_privilege(
        'anon',
        'public.set_offer_images(uuid,text[])',
        'EXECUTE'
    ),
    'Gost ne more upravljati fotografij'
);

SELECT ok(
    NOT has_table_privilege(
        'authenticated',
        'public.offer_images',
        'INSERT'
    ),
    'Neposredno dodajanje zapisov ni dovoljeno'
);


-- 2. Prijava kot ponudnik

SELECT set_config(
    'request.jwt.claims',
    json_build_object(
        'sub', (
            SELECT id FROM auth.users
            WHERE email = 'ponudnik@bigdeal.test'
        ),
        'role', 'authenticated'
    )::TEXT,
    TRUE
);

SET LOCAL ROLE authenticated;


-- 3. Nastavitev fotografij

SELECT lives_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY[
            current_setting('test.image_prefix') || 'test-1.jpg',
            current_setting('test.image_prefix') || 'test-2.jpg',
            current_setting('test.image_prefix') || 'test-3.jpg'
        ]
    )$$,
    'Ponudnik lahko nastavi tri fotografije'
);

SELECT is(
    (
        SELECT image_path FROM offers
        WHERE id = current_setting('test.offer_id')::UUID
    ),
    current_setting('test.image_prefix') || 'test-1.jpg',
    'Prva fotografija postane naslovna'
);

SELECT is(
    (
        SELECT ARRAY_AGG(sort_order ORDER BY sort_order)
        FROM offer_images
        WHERE offer_id = current_setting('test.offer_id')::UUID
    ),
    ARRAY[2, 3]::SMALLINT[],
    'Dodatne fotografije imajo pravilen vrstni red'
);


-- 4. Preverjanje neveljavnih vhodov

SELECT throws_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY[
            current_setting('test.image_prefix') || 'test-1.jpg',
            current_setting('test.image_prefix') || 'test-1.jpg'
        ]
    )$$,
    'P0001',
    'VALIDATION_ERROR',
    'Podvojene fotografije niso dovoljene'
);

SELECT throws_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY_FILL('test.jpg'::TEXT, ARRAY[6])
    )$$,
    'P0001',
    'VALIDATION_ERROR',
    'Največ pet fotografij'
);

SELECT throws_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY[]::TEXT[]
    )$$,
    'P0001',
    'VALIDATION_ERROR',
    'Aktivna ponudba mora imeti fotografijo'
);

SELECT throws_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY[
            current_setting('test.image_prefix')
                || 'ne-obstaja.jpg'
        ]
    )$$,
    'P0001',
    'VALIDATION_ERROR',
    'Fotografija mora obstajati v Storage'
);

SELECT throws_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY['drugo-podjetje/test.jpg']
    )$$,
    'P0001',
    'VALIDATION_ERROR',
    'Pot mora pripadati ustrezni ponudbi'
);


-- 5. Spreminjanje in odstranjevanje fotografij

SELECT lives_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY[
            current_setting('test.image_prefix') || 'test-3.jpg',
            current_setting('test.image_prefix') || 'test-1.jpg'
        ]
    )$$,
    'Ponudnik lahko spremeni galerijo'
);

SELECT is(
    (
        SELECT image_path FROM offers
        WHERE id = current_setting('test.offer_id')::UUID
    ),
    current_setting('test.image_prefix') || 'test-3.jpg',
    'Naslovna fotografija je uspešno zamenjana'
);

SELECT is(
    (
        SELECT COUNT(*) FROM offer_images
        WHERE offer_id = current_setting('test.offer_id')::UUID
    ),
    1::BIGINT,
    'Odstranjena fotografija ni več v galeriji'
);

SELECT is(
    (
        SELECT image_path FROM offer_images
        WHERE offer_id = current_setting('test.offer_id')::UUID
    ),
    current_setting('test.image_prefix') || 'test-1.jpg',
    'Preostala dodatna fotografija je pravilna'
);


-- 6. Javni dostop

RESET ROLE;

SELECT set_config('request.jwt.claims', '', TRUE);
SET LOCAL ROLE anon;

SELECT is(
    (
        SELECT COUNT(*) FROM offer_images
        WHERE offer_id = current_setting('test.offer_id')::UUID
    ),
    1::BIGINT,
    'Gost lahko vidi fotografije javne ponudbe'
);


-- 7. Kupec nima dovoljenja za urejanje

RESET ROLE;

SELECT set_config(
    'request.jwt.claims',
    json_build_object(
        'sub', (
            SELECT id FROM auth.users
            WHERE email = 'kupec@bigdeal.test'
        ),
        'role', 'authenticated'
    )::TEXT,
    TRUE
);

SET LOCAL ROLE authenticated;

SELECT throws_ok(
    $$SELECT set_offer_images(
        current_setting('test.offer_id')::UUID,
        ARRAY[
            current_setting('test.image_prefix') || 'test-1.jpg'
        ]
    )$$,
    'P0001',
    'FORBIDDEN',
    'Kupec ne more urejati fotografij ponudnika'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
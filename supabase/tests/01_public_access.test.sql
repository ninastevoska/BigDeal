-- ============================================================
-- BigDeal testi: javni dostop (gost)
-- Testi uporabljajo demo podatke iz supabase/seed.sql.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(20);

-- Gost: brez prijave
SELECT set_config('request.jwt.claims', '', true);
SET LOCAL ROLE anon;


-- 1. Iskanje ponudb

SELECT is(
    (SELECT COUNT(*) FROM search_offers(p_limit => 200)),
    44::BIGINT,
    'search_offers vrne vseh 44 javnih ponudb iz seeda'
);

SELECT ok(
    (SELECT bool_and(category_slug = 'food-and-drinks') FROM search_offers('food-and-drinks')),
    'Filter po kategoriji vrne samo ponudbe iz te kategorije'
);

SELECT ok(
    (SELECT bool_and(type = 'RESERVABLE') FROM search_offers(p_type => 'RESERVABLE')),
    'Filter po vrsti vrne samo rezervacijske ponudbe'
);

SELECT ok(
    (
        SELECT COUNT(*) > 0 AND bool_and(city = 'Maribor')
        FROM search_offers(p_latitude => 46.5547, p_longitude => 15.6459, p_radius_meters => 5000)
    ),
    'Iskanje v radiju 5 km okoli Maribora vrne samo mariborske ponudbe'
);

SELECT ok(
    (
        SELECT bool_and(d1 <= d2)
        FROM (
            SELECT distance_meters AS d1, lead(distance_meters) OVER () AS d2
            FROM search_offers(p_latitude => 46.05, p_longitude => 14.5, p_limit => 200)
        ) AS x
        WHERE d2 IS NOT NULL
    ),
    'Rezultati z lokacijo so razvrščeni po oddaljenosti'
);

SELECT ok(
    (SELECT COUNT(*) >= 2 FROM search_offers(p_search => 'kava')),
    'Iskanje po besedilu najde ponudbe s »kava«'
);

SELECT is(
    (SELECT COUNT(*) FROM search_offers(p_search => 'xyz-ne-obstaja')),
    0::BIGINT,
    'Iskanje brez zadetkov vrne prazen seznam'
);

SELECT ok(
    (SELECT COUNT(*) >= 3 FROM get_map_locations(46.0511, 14.5062, 3000)),
    'Zemljevid vrne poslovalnice v Ljubljani'
);


-- 2. Branje tabel

SELECT is((SELECT COUNT(*) FROM categories), 8::BIGINT, 'Gost vidi 8 kategorij');

SELECT is((SELECT COUNT(*) FROM offers), 44::BIGINT, 'Gost vidi samo aktivne ponudbe');

SELECT is(
    (SELECT COUNT(*) FROM offers WHERE status = 'DRAFT'),
    0::BIGINT,
    'Gost ne vidi osnutkov'
);

SELECT is((SELECT COUNT(*) FROM businesses), 12::BIGINT, 'Gost vidi 12 potrjenih podjetij');

SELECT is((SELECT COUNT(*) FROM offer_inventory), 24::BIGINT, 'Gost vidi zalogo javnih ponudb');

SELECT is((SELECT COUNT(*) FROM pickup_slots), 48::BIGINT, 'Gost vidi prihodnje termine prevzema');

SELECT isnt(
    (
        SELECT id FROM offers
        WHERE id = '49f62909-b263-5bb4-9c3c-6cc096642460'
    ),
    NULL,
    'Podrobnosti posamezne ponudbe so javno dostopne'
);


-- 3. Prepovedan dostop

SELECT throws_ok(
    'SELECT * FROM reservations',
    '42501', NULL,
    'Gost nima dostopa do rezervacij'
);

SELECT throws_ok(
    'SELECT * FROM profiles',
    '42501', NULL,
    'Gost nima dostopa do profilov'
);

SELECT throws_ok(
    'SELECT * FROM audit_logs',
    '42501', NULL,
    'Gost nima dostopa do zgodovine dejanj'
);

SELECT throws_ok(
    $$SELECT * FROM create_reservation(
        '49f62909-b263-5bb4-9c3c-6cc096642460',
        'd9e67498-29a7-5184-ab08-d359de4d42e4',
        1, gen_random_uuid()
    )$$,
    '42501', NULL,
    'Gost ne more rezervirati'
);

SELECT throws_ok(
    $$INSERT INTO saved_offers (user_id, offer_id)
      VALUES (gen_random_uuid(), '4d7db72d-5d96-5614-a84e-3b97855c6b34')$$,
    '42501', NULL,
    'Gost ne more shranjevati ponudb'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
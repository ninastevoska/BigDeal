-- BigDeal testi: pridobivanje koordinat ponudb.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SET LOCAL search_path TO public, extensions;

SELECT plan(3);

-- Preverjanje dostopa neprijavljenega kupca.
SELECT set_config('request.jwt.claims', '', true);

SET LOCAL ROLE anon;

-- 1. Javna ponudba vrne pravilne koordinate poslovalnice.
SELECT results_eq(
    $$SELECT latitude, longitude
      FROM get_offer_route_destination(
          '0620a515-73b3-59a3-a48f-1b477356aa4e'
      )$$,
    $$VALUES (
        46.5547::DOUBLE PRECISION,
        15.6459::DOUBLE PRECISION
    )$$,
    'Javna ponudba vrne pravilne koordinate poslovalnice'
);

-- 2. Osnutek ponudbe ni javno dostopen.
SELECT is(
    (
        SELECT COUNT(*)
        FROM get_offer_route_destination(
            '46c46337-192d-50b1-a077-35c66ca8ac0c'
        )
    ),
    0::BIGINT,
    'Gost ne more pridobiti koordinat osnutka ponudbe'
);

-- 3. Neobstoječa ponudba vrne prazen rezultat.
SELECT is(
    (
        SELECT COUNT(*)
        FROM get_offer_route_destination(
            '00000000-0000-0000-0000-000000000000'
        )
    ),
    0::BIGINT,
    'Neobstoječa ponudba nima ciljne lokacije'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
-- ============================================================
-- BigDeal: podjetja, poslovalnice in odpiralni casi
-- ============================================================

-- 1. Podpora geografskim podatkom

CREATE EXTENSION IF NOT EXISTS postgis
WITH SCHEMA extensions;


-- 2. Status preverjanja podjetja

CREATE TYPE public.business_verification_status AS ENUM (
    'PENDING',
    'VERIFIED',
    'REJECTED'
);


-- 3. Tabela podjetij

CREATE TABLE public.businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL,
    legal_name TEXT NOT NULL,
    registration_number TEXT NOT NULL UNIQUE,
    tax_number TEXT NOT NULL UNIQUE,

    description TEXT,
    email TEXT NOT NULL,
    phone TEXT,
    website_url TEXT,
    logo_path TEXT,

    verification_status public.business_verification_status
        NOT NULL DEFAULT 'PENDING',

    verified_by UUID REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    verified_at TIMESTAMPTZ,
    rejection_reason TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT businesses_name_not_empty
        CHECK (char_length(TRIM(name)) BETWEEN 1 AND 150),

    CONSTRAINT businesses_legal_name_not_empty
        CHECK (char_length(TRIM(legal_name)) BETWEEN 1 AND 250),

    CONSTRAINT businesses_registration_number_not_empty
        CHECK (char_length(TRIM(registration_number)) > 0),

    CONSTRAINT businesses_tax_number_not_empty
        CHECK (char_length(TRIM(tax_number)) > 0),

    CONSTRAINT businesses_email_not_empty
        CHECK (char_length(TRIM(email)) > 0),

    CONSTRAINT businesses_verified_at_required
        CHECK (
            verification_status <> 'VERIFIED'
            OR verified_at IS NOT NULL
        ),

    CONSTRAINT businesses_rejection_reason_required
        CHECK (
            verification_status <> 'REJECTED'
            OR (
                rejection_reason IS NOT NULL
                AND char_length(TRIM(rejection_reason)) > 0
            )
        )
);


-- 4. Tabela poslovalnic

CREATE TABLE public.business_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    business_id UUID NOT NULL
        REFERENCES public.businesses(id)
        ON DELETE RESTRICT,

    name TEXT NOT NULL,
    street_address TEXT NOT NULL,
    city TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    country_code TEXT NOT NULL DEFAULT 'SI',

    location extensions.geography(POINT, 4326) NOT NULL,

    phone TEXT,
    timezone TEXT NOT NULL DEFAULT 'Europe/Ljubljana',

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT business_locations_name_not_empty
        CHECK (char_length(TRIM(name)) BETWEEN 1 AND 150),

    CONSTRAINT business_locations_address_not_empty
        CHECK (char_length(TRIM(street_address)) > 0),

    CONSTRAINT business_locations_city_not_empty
        CHECK (char_length(TRIM(city)) > 0),

    CONSTRAINT business_locations_postal_code_not_empty
        CHECK (char_length(TRIM(postal_code)) > 0),

    CONSTRAINT business_locations_country_code_format
        CHECK (country_code ~ '^[A-Z]{2}$'),

    CONSTRAINT business_locations_location_not_empty
        CHECK (
            NOT extensions.st_isempty(
                location::extensions.geometry
            )
        )
);


-- 5. Tabela odpiralnih casov

CREATE TABLE public.business_opening_hours (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    business_location_id UUID NOT NULL
        REFERENCES public.business_locations(id)
        ON DELETE CASCADE,

    day_of_week SMALLINT NOT NULL,
    opens_at TIME NOT NULL,
    closes_at TIME NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT business_opening_hours_valid_day
        CHECK (day_of_week BETWEEN 1 AND 7),

    CONSTRAINT business_opening_hours_valid_interval
        CHECK (opens_at < closes_at),

    CONSTRAINT business_opening_hours_unique_interval
        UNIQUE (
            business_location_id,
            day_of_week,
            opens_at,
            closes_at
        )
);


-- 6. Indeksi za ucinkovite poizvedbe

CREATE INDEX businesses_verification_status_idx
ON public.businesses (verification_status, is_active);

CREATE INDEX business_locations_business_id_idx
ON public.business_locations (business_id);

CREATE INDEX business_locations_location_idx
ON public.business_locations
USING GIST (location);


-- 7. Samodejno posodabljanje atributa updated_at

CREATE TRIGGER businesses_set_updated_at
BEFORE UPDATE ON public.businesses
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER business_locations_set_updated_at
BEFORE UPDATE ON public.business_locations
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER business_opening_hours_set_updated_at
BEFORE UPDATE ON public.business_opening_hours
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 8. Vklop Row Level Security

ALTER TABLE public.businesses
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.business_locations
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.business_opening_hours
ENABLE ROW LEVEL SECURITY;


-- 9. Omejitev neposrednega dostopa

REVOKE ALL ON TABLE
    public.businesses,
    public.business_locations,
    public.business_opening_hours
FROM PUBLIC, anon, authenticated;


-- Pravice dostopa in RLS politike bomo dodali
-- po vzpostavitvi poslovnih clanstev in pooblastil.
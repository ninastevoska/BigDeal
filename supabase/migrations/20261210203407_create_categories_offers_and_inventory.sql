-- ============================================================
-- BigDeal: kategorije, ponudbe in zaloga
-- ============================================================

-- 1. Vrste in statusi ponudb

CREATE TYPE public.offer_type AS ENUM (
    'PROMOTION',
    'RESERVABLE'
);

CREATE TYPE public.offer_status AS ENUM (
    'DRAFT',
    'ACTIVE',
    'PAUSED',
    'ARCHIVED'
);


-- 2. Tabela kategorij

CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,

    parent_id UUID
        REFERENCES public.categories(id)
        ON DELETE RESTRICT,

    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT categories_name_not_empty
        CHECK (char_length(TRIM(name)) BETWEEN 1 AND 100),

    CONSTRAINT categories_slug_format
        CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),

    CONSTRAINT categories_valid_parent
        CHECK (parent_id IS NULL OR parent_id <> id)
);


-- 3. Zacetne kategorije

INSERT INTO public.categories (
    name,
    slug,
    icon,
    sort_order
)
VALUES
    ('Hrana in pijača', 'food-and-drinks', 'utensils', 1),
    ('Živila', 'groceries', 'shopping-basket', 2),
    ('Moda in obutev', 'fashion', 'shirt', 3),
    ('Elektronika', 'electronics', 'smartphone', 4),
    ('Lepota in nega', 'beauty', 'sparkles', 5),
    ('Šport in prosti čas', 'sports', 'dumbbell', 6),
    ('Dom in vrt', 'home-and-garden', 'house', 7),
    ('Drugo', 'other', 'layout-grid', 8);


-- 4. Tabela ponudb

CREATE TABLE public.offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    business_location_id UUID NOT NULL
        REFERENCES public.business_locations(id)
        ON DELETE RESTRICT,

    category_id UUID NOT NULL
        REFERENCES public.categories(id)
        ON DELETE RESTRICT,

    created_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    type public.offer_type NOT NULL,

    title TEXT NOT NULL,
    description TEXT,
    image_path TEXT,

    original_price NUMERIC(12,2),
    discounted_price NUMERIC(12,2),
    discount_percentage NUMERIC(5,2),

    currency TEXT NOT NULL DEFAULT 'EUR',

    terms TEXT,

    status public.offer_status
        NOT NULL DEFAULT 'DRAFT',

    valid_from TIMESTAMPTZ,
    valid_until TIMESTAMPTZ,
    published_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT offers_title_not_empty
        CHECK (char_length(TRIM(title)) BETWEEN 1 AND 200),

    CONSTRAINT offers_original_price_valid
        CHECK (original_price IS NULL OR original_price > 0),

    CONSTRAINT offers_discounted_price_valid
        CHECK (discounted_price IS NULL OR discounted_price >= 0),

    CONSTRAINT offers_price_consistency
        CHECK (
            original_price IS NULL
            OR discounted_price IS NULL
            OR discounted_price < original_price
        ),

    CONSTRAINT offers_discount_percentage_valid
        CHECK (
            discount_percentage IS NULL
            OR discount_percentage > 0
            AND discount_percentage <= 100
        ),

    CONSTRAINT offers_discount_consistency
        CHECK (
            original_price IS NULL
            OR discounted_price IS NULL
            OR discount_percentage IS NULL
            OR discount_percentage = ROUND(
                (original_price - discounted_price)
                / NULLIF(original_price, 0) * 100,
                2
            )
        ),

    CONSTRAINT offers_currency_valid
        CHECK (currency = 'EUR'),

    CONSTRAINT offers_valid_period
        CHECK (
            valid_from IS NULL
            OR valid_until IS NULL
            OR valid_until > valid_from
        ),

    CONSTRAINT offers_publication_requirements
        CHECK (
            status NOT IN ('ACTIVE', 'PAUSED')
            OR (
                description IS NOT NULL
                AND char_length(TRIM(description)) > 0
                AND image_path IS NOT NULL
                AND char_length(TRIM(image_path)) > 0
                AND valid_from IS NOT NULL
                AND valid_until IS NOT NULL
                AND published_at IS NOT NULL
            )
        ),

    CONSTRAINT offers_reservable_price_required
        CHECK (
            type <> 'RESERVABLE'
            OR status NOT IN ('ACTIVE', 'PAUSED')
            OR (
                original_price IS NOT NULL
                AND discounted_price IS NOT NULL
            )
        )
);


-- 5. Tabela zaloge rezervacijskih ponudb

CREATE TABLE public.offer_inventory (
    offer_id UUID PRIMARY KEY
        REFERENCES public.offers(id)
        ON DELETE RESTRICT,

    total_quantity INTEGER NOT NULL DEFAULT 0,
    reserved_quantity INTEGER NOT NULL DEFAULT 0,
    collected_quantity INTEGER NOT NULL DEFAULT 0,

    available_quantity INTEGER
        GENERATED ALWAYS AS (
            total_quantity
            - reserved_quantity
            - collected_quantity
        ) STORED,

    max_quantity_per_user INTEGER,
    low_stock_threshold INTEGER,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT offer_inventory_total_nonnegative
        CHECK (total_quantity >= 0),

    CONSTRAINT offer_inventory_reserved_nonnegative
        CHECK (reserved_quantity >= 0),

    CONSTRAINT offer_inventory_collected_nonnegative
        CHECK (collected_quantity >= 0),

    CONSTRAINT offer_inventory_available_nonnegative
        CHECK (available_quantity >= 0),

    CONSTRAINT offer_inventory_max_per_user_valid
        CHECK (
            max_quantity_per_user IS NULL
            OR max_quantity_per_user > 0
        ),

    CONSTRAINT offer_inventory_low_stock_threshold_valid
        CHECK (
            low_stock_threshold IS NULL
            OR low_stock_threshold >= 0
        )
);


-- 6. Indeksi

CREATE INDEX categories_parent_id_idx
ON public.categories (parent_id);

CREATE INDEX offers_business_location_id_idx
ON public.offers (business_location_id);

CREATE INDEX offers_category_id_idx
ON public.offers (category_id);

CREATE INDEX offers_created_by_idx
ON public.offers (created_by);

CREATE INDEX offers_discovery_idx
ON public.offers (
    category_id,
    status,
    valid_from,
    valid_until
);

CREATE INDEX offers_location_status_idx
ON public.offers (
    business_location_id,
    status
);


-- 7. Samodejno posodabljanje atributa updated_at

CREATE TRIGGER categories_set_updated_at
BEFORE UPDATE ON public.categories
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER offers_set_updated_at
BEFORE UPDATE ON public.offers
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER offer_inventory_set_updated_at
BEFORE UPDATE ON public.offer_inventory
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 8. Vklop Row Level Security

ALTER TABLE public.categories
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.offers
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.offer_inventory
ENABLE ROW LEVEL SECURITY;


-- 9. Omejitev neposrednega dostopa

REVOKE ALL ON TABLE
    public.categories,
    public.offers,
    public.offer_inventory
FROM PUBLIC, anon, authenticated;


-- 10. Javni dostop do aktivnih kategorij

GRANT SELECT ON TABLE public.categories
TO anon, authenticated;

CREATE POLICY categories_select_active
ON public.categories
FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);


-- Pravice za dostop do ponudb in zaloge ter
-- poslovne funkcije bomo dodali v nadaljnjih migracijah.

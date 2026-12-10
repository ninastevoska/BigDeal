-- ============================================================
-- BigDeal: rezervacije, termini prevzema in prevzemne kode
-- ============================================================

-- 1. Statusi rezervacij

CREATE TYPE public.reservation_status AS ENUM (
    'CONFIRMED',
    'COMPLETED',
    'CANCELLED',
    'CANCELLED_BY_PROVIDER',
    'EXPIRED'
);


-- 2. Tabela terminov prevzema

CREATE TABLE public.pickup_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    offer_id UUID NOT NULL
        REFERENCES public.offers(id)
        ON DELETE RESTRICT,

    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,

    max_reservations INTEGER,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT pickup_slots_valid_interval
        CHECK (ends_at > starts_at),

    CONSTRAINT pickup_slots_max_reservations_valid
        CHECK (
            max_reservations IS NULL
            OR max_reservations > 0
        ),

    CONSTRAINT pickup_slots_unique_interval
        UNIQUE (offer_id, starts_at, ends_at),

    CONSTRAINT pickup_slots_offer_reference
        UNIQUE (id, offer_id)
);


-- 3. Tabela rezervacij

CREATE TABLE public.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    reservation_code TEXT NOT NULL UNIQUE,

    user_id UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    offer_id UUID NOT NULL
        REFERENCES public.offers(id)
        ON DELETE RESTRICT,

    pickup_slot_id UUID NOT NULL,

    quantity INTEGER NOT NULL,

    unit_price NUMERIC(12,2) NOT NULL,
    original_unit_price NUMERIC(12,2) NOT NULL,

    total_price NUMERIC(18,2)
        GENERATED ALWAYS AS (
            quantity * unit_price
        ) STORED,

    currency TEXT NOT NULL DEFAULT 'EUR',

    offer_title_snapshot TEXT NOT NULL,

    status public.reservation_status
        NOT NULL DEFAULT 'CONFIRMED',

    idempotency_key UUID NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    cancelled_at TIMESTAMPTZ,

    cancelled_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    cancellation_reason TEXT,

    completed_at TIMESTAMPTZ,

    completed_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    CONSTRAINT reservations_pickup_slot_offer_fk
        FOREIGN KEY (pickup_slot_id, offer_id)
        REFERENCES public.pickup_slots(id, offer_id)
        ON DELETE RESTRICT,

    CONSTRAINT reservations_quantity_valid
        CHECK (quantity > 0),

    CONSTRAINT reservations_unit_price_valid
        CHECK (unit_price >= 0),

    CONSTRAINT reservations_original_price_valid
        CHECK (original_unit_price > 0),

    CONSTRAINT reservations_price_consistency
        CHECK (unit_price < original_unit_price),

    CONSTRAINT reservations_currency_valid
        CHECK (currency = 'EUR'),

    CONSTRAINT reservations_code_not_empty
        CHECK (char_length(TRIM(reservation_code)) > 0),

    CONSTRAINT reservations_title_not_empty
        CHECK (char_length(TRIM(offer_title_snapshot)) > 0),

    CONSTRAINT reservations_valid_expiration
        CHECK (expires_at > created_at),

    CONSTRAINT reservations_active_user_required
        CHECK (
            status <> 'CONFIRMED'
            OR user_id IS NOT NULL
        ),

    CONSTRAINT reservations_idempotency_unique
        UNIQUE (user_id, idempotency_key),

    CONSTRAINT reservations_cancellation_consistency
        CHECK (
            (
                status IN ('CANCELLED', 'CANCELLED_BY_PROVIDER')
                AND cancelled_at IS NOT NULL
            )
            OR
            (
                status NOT IN ('CANCELLED', 'CANCELLED_BY_PROVIDER')
                AND cancelled_at IS NULL
                AND cancelled_by IS NULL
                AND cancellation_reason IS NULL
            )
        ),

    CONSTRAINT reservations_provider_cancellation_reason
        CHECK (
            status <> 'CANCELLED_BY_PROVIDER'
            OR (
                cancellation_reason IS NOT NULL
                AND char_length(TRIM(cancellation_reason)) > 0
            )
        ),

    CONSTRAINT reservations_completion_consistency
        CHECK (
            (
                status = 'COMPLETED'
                AND completed_at IS NOT NULL
            )
            OR
            (
                status <> 'COMPLETED'
                AND completed_at IS NULL
                AND completed_by IS NULL
            )
        ),

    CONSTRAINT reservations_cancellation_time_valid
        CHECK (
            cancelled_at IS NULL
            OR cancelled_at >= created_at
        ),

    CONSTRAINT reservations_completion_time_valid
        CHECK (
            completed_at IS NULL
            OR completed_at >= created_at
        )
);


-- 4. Tabela prevzemnih kod

CREATE TABLE public.reservation_tokens (
    reservation_id UUID PRIMARY KEY
        REFERENCES public.reservations(id)
        ON DELETE CASCADE,

    token_hash TEXT NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,

    CONSTRAINT reservation_tokens_hash_not_empty
        CHECK (char_length(TRIM(token_hash)) > 0),

    CONSTRAINT reservation_tokens_expiration_valid
        CHECK (expires_at > created_at),

    CONSTRAINT reservation_tokens_usage_time_valid
        CHECK (
            used_at IS NULL
            OR (
                used_at >= created_at
                AND used_at <= expires_at
            )
        ),

    CONSTRAINT reservation_tokens_revocation_time_valid
        CHECK (
            revoked_at IS NULL
            OR revoked_at >= created_at
        ),

    CONSTRAINT reservation_tokens_usage_consistency
        CHECK (
            used_at IS NULL
            OR revoked_at IS NULL
        )
);


-- 5. Indeksi

CREATE INDEX pickup_slots_offer_start_idx
ON public.pickup_slots (offer_id, starts_at);

CREATE INDEX reservations_user_created_at_idx
ON public.reservations (user_id, created_at DESC);

CREATE INDEX reservations_offer_status_idx
ON public.reservations (offer_id, status);

CREATE INDEX reservations_pickup_slot_status_idx
ON public.reservations (pickup_slot_id, status);

CREATE INDEX reservations_user_offer_idx
ON public.reservations (user_id, offer_id);

CREATE INDEX reservations_expiration_idx
ON public.reservations (expires_at)
WHERE status = 'CONFIRMED';


-- 6. Samodejno posodabljanje atributa updated_at

CREATE TRIGGER pickup_slots_set_updated_at
BEFORE UPDATE ON public.pickup_slots
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER reservations_set_updated_at
BEFORE UPDATE ON public.reservations
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 7. Vklop Row Level Security

ALTER TABLE public.pickup_slots
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.reservations
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.reservation_tokens
ENABLE ROW LEVEL SECURITY;


-- 8. Omejevanje neposrednega dostopa

REVOKE ALL ON TABLE
    public.pickup_slots,
    public.reservations,
    public.reservation_tokens
FROM PUBLIC, anon, authenticated;


-- 9. Uporabnik lahko pregleda lastne rezervacije

GRANT SELECT ON TABLE public.reservations
TO authenticated;

CREATE POLICY reservations_select_own
ON public.reservations
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);


-- Ustvarjanje, preklic, potek in potrjevanje rezervacij
-- bodo potekali prek transakcijsko varnih zalednih funkcij.
--
-- Neposreden dostop do prevzemnih kod ni dovoljen.
--
-- Pravice ponudnikov in javni dostop do razpolozljivih
-- terminov bomo uredili v nadaljnjih migracijah.
-- ============================================================
-- BigDeal: administracija in sledljivost poslovnih dejanj
-- ============================================================

-- 1. Administratorji platforme

CREATE TABLE public.platform_admins (
    user_id UUID PRIMARY KEY
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. Zgodovina poslovnih in administratorskih dejanj

CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    actor_id UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    business_id UUID
        REFERENCES public.businesses(id)
        ON DELETE RESTRICT,

    business_location_id UUID
        REFERENCES public.business_locations(id)
        ON DELETE RESTRICT,

    action TEXT NOT NULL,

    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,

    old_values JSONB,
    new_values JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT audit_logs_action_not_empty
        CHECK (char_length(TRIM(action)) BETWEEN 1 AND 100),

    CONSTRAINT audit_logs_entity_type_not_empty
        CHECK (char_length(TRIM(entity_type)) BETWEEN 1 AND 100),

    CONSTRAINT audit_logs_old_values_object
        CHECK (
            old_values IS NULL
            OR jsonb_typeof(old_values) = 'object'
        ),

    CONSTRAINT audit_logs_new_values_object
        CHECK (
            new_values IS NULL
            OR jsonb_typeof(new_values) = 'object'
        ),

    CONSTRAINT audit_logs_location_requires_business
        CHECK (
            business_location_id IS NULL
            OR business_id IS NOT NULL
        )
);


-- 3. Zagotavljanje pripadnosti poslovalnice podjetju

ALTER TABLE public.business_locations
ADD CONSTRAINT business_locations_id_business_unique
UNIQUE (id, business_id);

ALTER TABLE public.audit_logs
ADD CONSTRAINT audit_logs_location_business_fk
FOREIGN KEY (business_location_id, business_id)
REFERENCES public.business_locations (id, business_id)
ON DELETE RESTRICT;


-- 4. Indeksi

CREATE INDEX audit_logs_actor_id_idx
ON public.audit_logs (actor_id);

CREATE INDEX audit_logs_business_created_at_idx
ON public.audit_logs (business_id, created_at DESC);

CREATE INDEX audit_logs_location_created_at_idx
ON public.audit_logs (
    business_location_id,
    created_at DESC
);

CREATE INDEX audit_logs_entity_idx
ON public.audit_logs (
    entity_type,
    entity_id,
    created_at DESC
);

CREATE INDEX audit_logs_created_at_idx
ON public.audit_logs (created_at DESC);


-- 5. Samodejno posodabljanje atributa updated_at

CREATE TRIGGER platform_admins_set_updated_at
BEFORE UPDATE ON public.platform_admins
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 6. Vklop Row Level Security

ALTER TABLE public.platform_admins
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.audit_logs
ENABLE ROW LEVEL SECURITY;


-- 7. Omejevanje neposrednega dostopa

REVOKE ALL ON TABLE
    public.platform_admins,
    public.audit_logs
FROM PUBLIC, anon, authenticated;


-- Administratorske pravice se dodeljujejo izkljucno
-- prek nadzorovanega zalednega postopka.
--
-- Zapisi zgodovine nastajajo na zalednem sistemu.
-- Uporabniki jih ne morejo neposredno ustvarjati,
-- spreminjati ali brisati.
--
-- Pravice za pregled zgodovine poslovnih dejanj
-- bomo uredili skupaj s poslovnimi pooblastili.
--
-- Zgodovina ne sme vsebovati gesel, skrivnih kljucev,
-- avtentikacijskih zetonov, prevzemnih kod ali
-- nepotrebnih osebnih podatkov.
-- ============================================================
-- BigDeal: poslovna clanstva, pooblastila in povabila
-- ============================================================

-- 1. Poslovne vloge

CREATE TYPE public.business_member_role AS ENUM (
    'OWNER',
    'EMPLOYEE'
);


-- 2. Statusi povabil

CREATE TYPE public.business_invitation_status AS ENUM (
    'PENDING',
    'ACCEPTED',
    'REVOKED',
    'EXPIRED'
);


-- 3. Tabela poslovnih clanstev

CREATE TABLE public.business_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    business_id UUID NOT NULL
        REFERENCES public.businesses(id)
        ON DELETE RESTRICT,

    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    role public.business_member_role
        NOT NULL DEFAULT 'EMPLOYEE',

    can_manage_offers BOOLEAN NOT NULL DEFAULT FALSE,
    can_manage_reservations BOOLEAN NOT NULL DEFAULT FALSE,
    can_confirm_pickups BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_statistics BOOLEAN NOT NULL DEFAULT FALSE,
    can_manage_team BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_audit_logs BOOLEAN NOT NULL DEFAULT FALSE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT business_members_unique_membership
        UNIQUE (business_id, user_id),

    CONSTRAINT business_members_revocation_consistency
        CHECK (
            (is_active AND revoked_at IS NULL)
            OR
            (NOT is_active AND revoked_at IS NOT NULL)
        )
);


-- 4. Tabela povabil zaposlenim

CREATE TABLE public.business_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    business_id UUID NOT NULL
        REFERENCES public.businesses(id)
        ON DELETE RESTRICT,

    invited_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    email TEXT NOT NULL,

    token_hash TEXT NOT NULL UNIQUE,

    can_manage_offers BOOLEAN NOT NULL DEFAULT FALSE,
    can_manage_reservations BOOLEAN NOT NULL DEFAULT FALSE,
    can_confirm_pickups BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_statistics BOOLEAN NOT NULL DEFAULT FALSE,
    can_manage_team BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_audit_logs BOOLEAN NOT NULL DEFAULT FALSE,

    status public.business_invitation_status
        NOT NULL DEFAULT 'PENDING',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
        DEFAULT (NOW() + INTERVAL '7 days'),

    accepted_at TIMESTAMPTZ,

    accepted_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    revoked_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT business_invitations_email_not_empty
        CHECK (char_length(TRIM(email)) BETWEEN 1 AND 254),

    CONSTRAINT business_invitations_email_normalized
        CHECK (email = LOWER(TRIM(email))),

    CONSTRAINT business_invitations_valid_expiration
        CHECK (expires_at > created_at),

    CONSTRAINT business_invitations_token_not_empty
        CHECK (char_length(TRIM(token_hash)) > 0),

    CONSTRAINT business_invitations_acceptance_consistency
        CHECK (
            (status = 'ACCEPTED' AND accepted_at IS NOT NULL)
            OR
            (status <> 'ACCEPTED' AND accepted_at IS NULL)
        ),

    CONSTRAINT business_invitations_revocation_consistency
        CHECK (
            (status = 'REVOKED' AND revoked_at IS NOT NULL)
            OR
            (status <> 'REVOKED' AND revoked_at IS NULL)
        )
);


-- 5. Indeksi

CREATE INDEX business_members_user_id_idx
ON public.business_members (user_id);

CREATE INDEX business_members_active_members_idx
ON public.business_members (business_id, role)
WHERE is_active = TRUE;

CREATE INDEX business_invitations_business_id_idx
ON public.business_invitations (business_id);

CREATE INDEX business_invitations_email_idx
ON public.business_invitations (email);

CREATE INDEX business_invitations_expiration_idx
ON public.business_invitations (expires_at)
WHERE status = 'PENDING';

CREATE UNIQUE INDEX business_invitations_pending_unique_idx
ON public.business_invitations (business_id, email)
WHERE status = 'PENDING';


-- 6. Samodejno posodabljanje atributa updated_at

CREATE TRIGGER business_members_set_updated_at
BEFORE UPDATE ON public.business_members
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER business_invitations_set_updated_at
BEFORE UPDATE ON public.business_invitations
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 7. Vklop Row Level Security

ALTER TABLE public.business_members
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.business_invitations
ENABLE ROW LEVEL SECURITY;


-- 8. Omejevanje neposrednega dostopa

REVOKE ALL ON TABLE
    public.business_members,
    public.business_invitations
FROM PUBLIC, anon, authenticated;


-- 9. Uporabnik lahko pregleda lastna clanstva

GRANT SELECT ON TABLE public.business_members
TO authenticated;

CREATE POLICY business_members_select_own
ON public.business_members
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);


-- Ustvarjanje in spreminjanje clanstev ter povabil
-- bo potekalo prek nadzorovanih zalednih funkcij.

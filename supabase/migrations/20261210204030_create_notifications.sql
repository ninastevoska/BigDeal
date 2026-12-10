-- ============================================================
-- BigDeal: obvestila, nastavitve in dostava obvestil
-- ============================================================

-- 1. Vrste obvestil

CREATE TYPE public.notification_type AS ENUM (
    'RESERVATION_CONFIRMED',
    'RESERVATION_REMINDER',
    'RESERVATION_CANCELLED',
    'RESERVATION_CANCELLED_BY_PROVIDER',
    'RESERVATION_COMPLETED',
    'RESERVATION_EXPIRED',
    'NEW_RESERVATION',
    'LOW_STOCK',
    'SOLD_OUT',
    'STOCK_AVAILABLE',
    'INVITATION_ACCEPTED',
    'PERMISSIONS_CHANGED',
    'BUSINESS_VERIFIED',
    'BUSINESS_REJECTED',
    'INTEREST_OFFER',
    'FAVORITE_BUSINESS_OFFER',
    'SAVED_OFFER_EXPIRING',
    'PROMOTIONAL_DIGEST'
);


-- 2. Kanali in statusi dostave

CREATE TYPE public.notification_channel AS ENUM (
    'IN_APP',
    'PUSH',
    'EMAIL'
);

CREATE TYPE public.notification_delivery_status AS ENUM (
    'PENDING',
    'PROCESSING',
    'SENT',
    'FAILED',
    'CANCELLED'
);


-- 3. Tabela obvestil

CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    type public.notification_type NOT NULL,

    title TEXT NOT NULL,
    body TEXT NOT NULL,

    offer_id UUID
        REFERENCES public.offers(id)
        ON DELETE SET NULL,

    reservation_id UUID
        REFERENCES public.reservations(id)
        ON DELETE SET NULL,

    business_id UUID
        REFERENCES public.businesses(id)
        ON DELETE SET NULL,

    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

    deduplication_key TEXT,

    read_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT notifications_title_not_empty
        CHECK (char_length(TRIM(title)) BETWEEN 1 AND 200),

    CONSTRAINT notifications_body_not_empty
        CHECK (char_length(TRIM(body)) > 0),

    CONSTRAINT notifications_metadata_object
        CHECK (jsonb_typeof(metadata) = 'object'),

    CONSTRAINT notifications_unique_event
        UNIQUE (user_id, deduplication_key),

    CONSTRAINT notifications_read_time_valid
        CHECK (
            read_at IS NULL
            OR read_at >= created_at
        )
);


-- 4. Nastavitve obvescanja

CREATE TABLE public.notification_preferences (
    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    notification_type public.notification_type NOT NULL,
    channel public.notification_channel NOT NULL,

    is_enabled BOOLEAN NOT NULL DEFAULT FALSE,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, notification_type, channel),

    CONSTRAINT notification_preferences_required_in_app
        CHECK (
            channel <> 'IN_APP'
            OR notification_type NOT IN (
                'RESERVATION_CONFIRMED',
                'RESERVATION_REMINDER',
                'RESERVATION_CANCELLED',
                'RESERVATION_CANCELLED_BY_PROVIDER',
                'RESERVATION_COMPLETED',
                'RESERVATION_EXPIRED'
            )
            OR is_enabled = TRUE
        )
);


-- 5. Uporabniske naprave

CREATE TABLE public.user_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    push_token TEXT NOT NULL UNIQUE,

    platform TEXT NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT user_devices_platform_valid
        CHECK (platform IN ('ANDROID', 'IOS')),

    CONSTRAINT user_devices_push_token_not_empty
        CHECK (char_length(TRIM(push_token)) > 0)
);


-- 6. Evidenca dostave obvestil

CREATE TABLE public.notification_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    notification_id UUID NOT NULL
        REFERENCES public.notifications(id)
        ON DELETE CASCADE,

    device_id UUID
        REFERENCES public.user_devices(id)
        ON DELETE CASCADE,

    channel public.notification_channel NOT NULL,

    status public.notification_delivery_status
        NOT NULL DEFAULT 'PENDING',

    attempt_count INTEGER NOT NULL DEFAULT 0,

    scheduled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    next_attempt_at TIMESTAMPTZ,
    processing_started_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,

    provider_message_id TEXT,
    error_message TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT notification_deliveries_channel_valid
        CHECK (channel IN ('PUSH', 'EMAIL')),

    CONSTRAINT notification_deliveries_device_consistency
        CHECK (
            (channel = 'PUSH' AND device_id IS NOT NULL)
            OR
            (channel = 'EMAIL' AND device_id IS NULL)
        ),

    CONSTRAINT notification_deliveries_attempt_count_valid
        CHECK (attempt_count >= 0),

    CONSTRAINT notification_deliveries_sent_consistency
        CHECK (
            (status = 'SENT' AND sent_at IS NOT NULL)
            OR
            (status <> 'SENT' AND sent_at IS NULL)
        )
);


-- 7. Preprecevanje podvajanja dostave

CREATE UNIQUE INDEX notification_deliveries_email_unique_idx
ON public.notification_deliveries (notification_id)
WHERE channel = 'EMAIL';

CREATE UNIQUE INDEX notification_deliveries_push_unique_idx
ON public.notification_deliveries (
    notification_id,
    device_id
)
WHERE channel = 'PUSH';


-- 8. Indeksi

CREATE INDEX notifications_user_created_at_idx
ON public.notifications (user_id, created_at DESC);

CREATE INDEX notifications_unread_idx
ON public.notifications (user_id, created_at DESC)
WHERE read_at IS NULL;

CREATE INDEX notifications_offer_id_idx
ON public.notifications (offer_id);

CREATE INDEX notifications_reservation_id_idx
ON public.notifications (reservation_id);

CREATE INDEX notifications_business_id_idx
ON public.notifications (business_id);

CREATE INDEX user_devices_active_user_idx
ON public.user_devices (user_id)
WHERE is_active = TRUE;

CREATE INDEX notification_deliveries_pending_idx
ON public.notification_deliveries (scheduled_at)
WHERE status = 'PENDING';

CREATE INDEX notification_deliveries_retry_idx
ON public.notification_deliveries (next_attempt_at)
WHERE status = 'FAILED';

CREATE INDEX notification_deliveries_device_id_idx
ON public.notification_deliveries (device_id);


-- 9. Samodejno posodabljanje atributa updated_at

CREATE TRIGGER notification_preferences_set_updated_at
BEFORE UPDATE ON public.notification_preferences
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER user_devices_set_updated_at
BEFORE UPDATE ON public.user_devices
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER notification_deliveries_set_updated_at
BEFORE UPDATE ON public.notification_deliveries
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 10. Vklop Row Level Security

ALTER TABLE public.notifications
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.notification_preferences
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.user_devices
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.notification_deliveries
ENABLE ROW LEVEL SECURITY;


-- 11. Omejevanje neposrednega dostopa

REVOKE ALL ON TABLE
    public.notifications,
    public.notification_preferences,
    public.user_devices,
    public.notification_deliveries
FROM PUBLIC, anon, authenticated;


-- 12. Dostop do lastnih obvestil

GRANT SELECT ON TABLE public.notifications
TO authenticated;

GRANT UPDATE (read_at)
ON TABLE public.notifications
TO authenticated;

CREATE POLICY notifications_select_own
ON public.notifications
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);

CREATE POLICY notifications_update_own
ON public.notifications
FOR UPDATE
TO authenticated
USING (
    user_id = (SELECT auth.uid())
)
WITH CHECK (
    user_id = (SELECT auth.uid())
);


-- 13. Dostop do lastnih nastavitev obvescanja

GRANT SELECT ON TABLE public.notification_preferences
TO authenticated;

GRANT INSERT (
    user_id,
    notification_type,
    channel,
    is_enabled
)
ON TABLE public.notification_preferences
TO authenticated;

GRANT UPDATE (is_enabled)
ON TABLE public.notification_preferences
TO authenticated;

CREATE POLICY notification_preferences_select_own
ON public.notification_preferences
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);

CREATE POLICY notification_preferences_insert_own
ON public.notification_preferences
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
);

CREATE POLICY notification_preferences_update_own
ON public.notification_preferences
FOR UPDATE
TO authenticated
USING (
    user_id = (SELECT auth.uid())
)
WITH CHECK (
    user_id = (SELECT auth.uid())
);


-- Ustvarjanje obvestil, registracija naprav in posiljanje
-- obvestil bodo potekali prek zalednih funkcij.
--
-- Evidenca dostave ni neposredno dostopna uporabnikom.
--
-- Privzete nastavitve, obvezna operativna obvestila,
-- preverjanje prejemnikov, promocijske omejitve in
-- casovno nacrtovani opomniki bodo urejeni v poslovni logiki.
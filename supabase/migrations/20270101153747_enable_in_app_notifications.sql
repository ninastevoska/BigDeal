-- ============================================================
-- BigDeal: sistem obvestil znotraj aplikacije (#72)
-- ============================================================

-- 1. Oznacitev posameznega obvestila kot prebranega.

CREATE FUNCTION public.mark_notification_read(
    p_notification_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
    WITH updated AS (
        UPDATE public.notifications
        SET read_at = NOW()
        WHERE id = p_notification_id
          AND user_id = (SELECT auth.uid())
          AND read_at IS NULL
        RETURNING id
    )
    SELECT EXISTS (SELECT 1 FROM updated);
$$;


-- 2. Oznacitev vseh lastnih obvestil kot prebranih.

CREATE FUNCTION public.mark_all_notifications_read()
RETURNS INTEGER
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
    WITH updated AS (
        UPDATE public.notifications
        SET read_at = NOW()
        WHERE user_id = (SELECT auth.uid())
          AND read_at IS NULL
        RETURNING id
    )
    SELECT COUNT(*)::INTEGER
    FROM updated;
$$;


-- 3. Dostop do funkcij imajo samo prijavljeni uporabniki.

REVOKE EXECUTE ON FUNCTION
    public.mark_notification_read(UUID),
    public.mark_all_notifications_read()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.mark_notification_read(UUID),
    public.mark_all_notifications_read()
TO authenticated;


-- 4. Omogocimo prejemanje sprememb prek Supabase Realtime.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_publication
        WHERE pubname = 'supabase_realtime'
    ) THEN
        CREATE PUBLICATION supabase_realtime;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'notifications'
    ) THEN
        ALTER PUBLICATION supabase_realtime
        ADD TABLE public.notifications;
    END IF;
END;
$$;
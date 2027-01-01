-- ============================================================
-- BigDeal: priprava povabil zaposlenim znotraj aplikacije
-- ============================================================

-- 1. Razsiritev statusov povabil in vrst obvestil

ALTER TYPE public.business_invitation_status
ADD VALUE IF NOT EXISTS 'DECLINED';

ALTER TYPE public.notification_type
ADD VALUE IF NOT EXISTS 'INVITATION_RECEIVED';


-- 2. Nastavitev vidnosti uporabnika pri iskanju zaposlenih

ALTER TABLE public.profiles
ADD COLUMN allow_team_search BOOLEAN NOT NULL DEFAULT FALSE;

GRANT UPDATE (allow_team_search)
ON TABLE public.profiles
TO authenticated;


-- 3. Povezava povabila s konkretnim uporabniskim racunom

ALTER TABLE public.business_invitations
ADD COLUMN recipient_user_id UUID
    REFERENCES public.profiles(id)
    ON DELETE SET NULL;

CREATE INDEX business_invitations_recipient_user_id_idx
ON public.business_invitations (recipient_user_id);

GRANT SELECT (recipient_user_id)
ON TABLE public.business_invitations
TO authenticated;


-- 4. Varno iskanje uporabnikov za povabilo v podjetje
--
-- Iskanje po imenu je dovoljeno samo za uporabnike,
-- ki so to izrecno omogocili.
--
-- Iskanje po e-posti zahteva celoten e-postni naslov.
-- E-postnih naslovov in drugih zasebnih podatkov ne vracamo.

CREATE FUNCTION public.search_invitable_users(
    p_business_id UUID,
    p_query TEXT
)
RETURNS TABLE (
    user_id UUID,
    first_name TEXT,
    last_name TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_query TEXT := LOWER(TRIM(COALESCE(p_query, '')));
BEGIN
    PERFORM public.require_business_permission(
        p_business_id,
        'can_manage_team'
    );

    -- Prekratke ali neveljavne poizvedbe zavrnemo.
    IF char_length(v_query) < 3
       OR char_length(v_query) > 254 THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        p.id,
        p.first_name,
        p.last_name
    FROM public.profiles AS p
    JOIN auth.users AS u
        ON u.id = p.id
    WHERE p.id <> (SELECT auth.uid())

      -- Povabimo lahko samo uporabnike s potrjeno e-posto.
      AND u.email IS NOT NULL
      AND u.email_confirmed_at IS NOT NULL

      -- Aktivnih clanov podjetja ne prikazujemo.
      AND NOT EXISTS (
          SELECT 1
          FROM public.business_members AS m
          WHERE m.business_id = p_business_id
            AND m.user_id = p.id
            AND m.is_active
      )

      AND (
          -- Tocno ujemanje e-postnega naslova.
          LOWER(u.email) = v_query

          OR (
              -- Iskanje po imenu zahteva soglasje uporabnika.
              p.allow_team_search = TRUE
              AND strpos(
                  LOWER(CONCAT_WS(
                      ' ',
                      p.first_name,
                      p.last_name
                  )),
                  v_query
              ) > 0
          )
      )

    ORDER BY
        p.first_name,
        p.last_name,
        p.id
    LIMIT 10;
END;
$$;


-- 5. Omejitev dostopa do funkcije

REVOKE EXECUTE ON FUNCTION
    public.search_invitable_users(UUID, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.search_invitable_users(UUID, TEXT)
TO authenticated;
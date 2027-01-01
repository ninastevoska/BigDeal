-- ============================================================
-- BigDeal: omejen dostop do profilnih fotografij v ekipi
-- ============================================================

-- 1. Preverjanje dovoljenja za pregled poslovnega profila

CREATE FUNCTION public.can_view_team_profile(
    p_business_id UUID,
    p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        public.has_business_permission(
            p_business_id,
            'can_manage_team'
        )
        AND (
            -- Aktivni clan izbranega podjetja.

            EXISTS (
                SELECT 1
                FROM public.business_members AS m
                WHERE m.business_id = p_business_id
                  AND m.user_id = p_user_id
                  AND m.is_active
            )

            OR

            -- Prejemnik veljavnega poslovnega povabila.

            EXISTS (
                SELECT 1
                FROM public.business_invitations AS i
                JOIN auth.users AS u
                    ON u.id = i.recipient_user_id
                WHERE i.business_id = p_business_id
                  AND i.recipient_user_id = p_user_id
                  AND i.status = 'PENDING'
                  AND i.expires_at > NOW()
                  AND u.email_confirmed_at IS NOT NULL
                  AND LOWER(u.email) = i.email
            )

            OR

            -- Uporabnik je dovolil iskanje svojega profila.

            EXISTS (
                SELECT 1
                FROM public.profiles AS p
                JOIN auth.users AS u
                    ON u.id = p.id
                WHERE p.id = p_user_id
                  AND p.allow_team_search
                  AND u.email_confirmed_at IS NOT NULL
            )
        );
$$;


-- 2. Pridobivanje podatkov za prikaz poslovnih profilov
--
-- Ne vracamo telefonskih stevilk, e-postnih naslovov
-- ali drugih zasebnih podatkov.

CREATE FUNCTION public.get_team_user_profiles(
    p_business_id UUID,
    p_user_ids UUID[]
)
RETURNS TABLE (
    user_id UUID,
    first_name TEXT,
    last_name TEXT,
    avatar_path TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM public.require_business_permission(
        p_business_id,
        'can_manage_team'
    );

    IF COALESCE(cardinality(p_user_ids), 0) > 50 THEN
        PERFORM public.raise_api_error('VALIDATION_ERROR');
    END IF;

    RETURN QUERY
    SELECT
        p.id,
        p.first_name,
        p.last_name,

        CASE
            WHEN split_part(p.avatar_path, '/', 1)
                 = p.id::TEXT
            THEN p.avatar_path
            ELSE NULL
        END

    FROM public.profiles AS p

    WHERE p.id = ANY(p_user_ids)
      AND public.can_view_team_profile(
          p_business_id,
          p.id
      );
END;
$$;


-- 3. Preverjanje dostopa do konkretne fotografije
--
-- Dovolimo dostop samo do trenutne profilne fotografije,
-- ki je shranjena v uporabnikovi lastni mapi.

CREATE FUNCTION public.can_read_team_avatar(
    p_path TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles AS p
        JOIN public.business_members AS m
            ON m.user_id = (SELECT auth.uid())
           AND m.is_active

        WHERE p.avatar_path = p_path

          AND split_part(p_path, '/', 1) = p.id::TEXT

          AND public.can_view_team_profile(
              m.business_id,
              p.id
          )
    );
$$;


-- 4. Dodatna politika branja profilnih fotografij
--
-- Obstojeca pravila za lastno fotografijo ostanejo.
-- Pravila za nalaganje, urejanje in brisanje se ne spremenijo.

CREATE POLICY profile_avatars_select_team_profiles
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'profile-avatars'
    AND public.can_read_team_avatar(name)
);


-- 5. Pravice izvajanja funkcij

REVOKE EXECUTE ON FUNCTION
    public.can_view_team_profile(UUID, UUID),
    public.get_team_user_profiles(UUID, UUID[]),
    public.can_read_team_avatar(TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_team_user_profiles(UUID, UUID[]),
    public.can_read_team_avatar(TEXT)
TO authenticated;
-- ============================================================
-- BigDeal: zaledne funkcije za podjetja, poslovalnice,
-- zaposlene in administracijo
-- ============================================================

-- 1. Interne pomozne funkcije (niso dostopne prek API-ja)

CREATE FUNCTION public.require_user()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := (SELECT auth.uid());
BEGIN
    IF v_user_id IS NULL THEN
        PERFORM public.raise_api_error('NOT_AUTHENTICATED');
    END IF;

    RETURN v_user_id;
END;
$$;

CREATE FUNCTION public.require_business_permission(
    p_business_id UUID,
    p_permission TEXT
)
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM public.require_user();

    IF NOT EXISTS (
        SELECT 1 FROM public.businesses WHERE id = p_business_id
    ) THEN
        PERFORM public.raise_api_error('BUSINESS_NOT_FOUND');
    END IF;

    IF NOT public.has_business_permission(p_business_id, p_permission) THEN
        PERFORM public.raise_api_error('FORBIDDEN', p_permission);
    END IF;
END;
$$;

CREATE FUNCTION public.require_business_owner(p_business_id UUID)
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM public.require_user();

    IF NOT EXISTS (
        SELECT 1 FROM public.businesses WHERE id = p_business_id
    ) THEN
        PERFORM public.raise_api_error('BUSINESS_NOT_FOUND');
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.business_members AS m
        WHERE m.business_id = p_business_id
          AND m.user_id = (SELECT auth.uid())
          AND m.role = 'OWNER'
          AND m.is_active
    ) THEN
        PERFORM public.raise_api_error('FORBIDDEN', 'owner');
    END IF;
END;
$$;

CREATE FUNCTION public.require_platform_admin()
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM public.require_user();

    IF NOT public.is_platform_admin() THEN
        PERFORM public.raise_api_error('FORBIDDEN', 'platform_admin');
    END IF;
END;
$$;

CREATE FUNCTION public.write_audit_log(
    p_business_id UUID,
    p_business_location_id UUID,
    p_action TEXT,
    p_entity_type TEXT,
    p_entity_id UUID,
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    INSERT INTO public.audit_logs (
        actor_id,
        business_id,
        business_location_id,
        action,
        entity_type,
        entity_id,
        old_values,
        new_values
    )
    VALUES (
        (SELECT auth.uid()),
        p_business_id,
        p_business_location_id,
        p_action,
        p_entity_type,
        p_entity_id,
        p_old_values,
        p_new_values
    );
$$;

CREATE FUNCTION public.create_notification(
    p_user_id UUID,
    p_type public.notification_type,
    p_title TEXT,
    p_body TEXT,
    p_offer_id UUID DEFAULT NULL,
    p_reservation_id UUID DEFAULT NULL,
    p_business_id UUID DEFAULT NULL,
    p_deduplication_key TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    INSERT INTO public.notifications (
        user_id,
        type,
        title,
        body,
        offer_id,
        reservation_id,
        business_id,
        deduplication_key
    )
    VALUES (
        p_user_id,
        p_type,
        p_title,
        p_body,
        p_offer_id,
        p_reservation_id,
        p_business_id,
        p_deduplication_key
    )
    ON CONFLICT (user_id, deduplication_key) DO NOTHING;
$$;

-- Obvestilo vsem aktivnim clanom podjetja z dolocenim pooblastilom.
CREATE FUNCTION public.notify_business_members(
    p_business_id UUID,
    p_permission TEXT,
    p_type public.notification_type,
    p_title TEXT,
    p_body TEXT,
    p_offer_id UUID DEFAULT NULL,
    p_reservation_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    INSERT INTO public.notifications (
        user_id,
        type,
        title,
        body,
        offer_id,
        reservation_id,
        business_id
    )
    SELECT
        m.user_id,
        p_type,
        p_title,
        p_body,
        p_offer_id,
        p_reservation_id,
        p_business_id
    FROM public.business_members AS m
    WHERE m.business_id = p_business_id
      AND m.is_active
      AND (
          m.role = 'OWNER'
          OR CASE p_permission
              WHEN 'can_manage_offers' THEN m.can_manage_offers
              WHEN 'can_manage_reservations' THEN m.can_manage_reservations
              WHEN 'can_confirm_pickups' THEN m.can_confirm_pickups
              WHEN 'can_manage_team' THEN m.can_manage_team
              ELSE FALSE
          END
      );
$$;

-- Clan brez vloge lastnika ne sme dodeliti pooblastila,
-- ki ga sam nima.
CREATE FUNCTION public.assert_can_grant_permissions(
    p_business_id UUID,
    p_can_manage_offers BOOLEAN,
    p_can_manage_reservations BOOLEAN,
    p_can_confirm_pickups BOOLEAN,
    p_can_view_statistics BOOLEAN,
    p_can_manage_team BOOLEAN,
    p_can_view_audit_logs BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF (p_can_manage_offers AND NOT public.has_business_permission(p_business_id, 'can_manage_offers'))
       OR (p_can_manage_reservations AND NOT public.has_business_permission(p_business_id, 'can_manage_reservations'))
       OR (p_can_confirm_pickups AND NOT public.has_business_permission(p_business_id, 'can_confirm_pickups'))
       OR (p_can_view_statistics AND NOT public.has_business_permission(p_business_id, 'can_view_statistics'))
       OR (p_can_manage_team AND NOT public.has_business_permission(p_business_id, 'can_manage_team'))
       OR (p_can_view_audit_logs AND NOT public.has_business_permission(p_business_id, 'can_view_audit_logs'))
    THEN
        PERFORM public.raise_api_error('PERMISSION_ESCALATION');
    END IF;
END;
$$;

CREATE FUNCTION public.make_point(
    p_latitude DOUBLE PRECISION,
    p_longitude DOUBLE PRECISION
)
RETURNS extensions.geography
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
BEGIN
    IF p_latitude IS NULL OR p_longitude IS NULL
       OR p_latitude NOT BETWEEN -90 AND 90
       OR p_longitude NOT BETWEEN -180 AND 180
    THEN
        PERFORM public.raise_api_error('INVALID_COORDINATES');
    END IF;

    RETURN extensions.st_setsrid(
        extensions.st_makepoint(p_longitude, p_latitude),
        4326
    )::extensions.geography;
END;
$$;

CREATE FUNCTION public.hash_token(p_token TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
    SELECT encode(
        extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'),
        'hex'
    );
$$;

REVOKE EXECUTE ON FUNCTION
    public.require_user(),
    public.require_business_permission(UUID, TEXT),
    public.require_business_owner(UUID),
    public.require_platform_admin(),
    public.write_audit_log(UUID, UUID, TEXT, TEXT, UUID, JSONB, JSONB),
    public.create_notification(UUID, public.notification_type, TEXT, TEXT, UUID, UUID, UUID, TEXT),
    public.notify_business_members(UUID, TEXT, public.notification_type, TEXT, TEXT, UUID, UUID),
    public.assert_can_grant_permissions(UUID, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN),
    public.make_point(DOUBLE PRECISION, DOUBLE PRECISION),
    public.hash_token(TEXT)
FROM PUBLIC, anon, authenticated;


-- 2. Registracija podjetja
-- Ustvari podjetje (status PENDING), prvo poslovalnico in
-- clanstvo prijavljenega uporabnika z vlogo OWNER.

CREATE FUNCTION public.register_business(
    p_name TEXT,
    p_legal_name TEXT,
    p_registration_number TEXT,
    p_tax_number TEXT,
    p_email TEXT,
    p_location_name TEXT,
    p_street_address TEXT,
    p_city TEXT,
    p_postal_code TEXT,
    p_latitude DOUBLE PRECISION,
    p_longitude DOUBLE PRECISION,
    p_description TEXT DEFAULT NULL,
    p_phone TEXT DEFAULT NULL,
    p_website_url TEXT DEFAULT NULL,
    p_location_phone TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := public.require_user();
    v_business_id UUID;
    v_location_id UUID;
BEGIN
    BEGIN
        INSERT INTO public.businesses (
            name,
            legal_name,
            registration_number,
            tax_number,
            description,
            email,
            phone,
            website_url
        )
        VALUES (
            TRIM(p_name),
            TRIM(p_legal_name),
            TRIM(p_registration_number),
            UPPER(TRIM(p_tax_number)),
            NULLIF(TRIM(p_description), ''),
            LOWER(TRIM(p_email)),
            NULLIF(TRIM(p_phone), ''),
            NULLIF(TRIM(p_website_url), '')
        )
        RETURNING id INTO v_business_id;
    EXCEPTION
        WHEN unique_violation THEN
            PERFORM public.raise_api_error('BUSINESS_ALREADY_REGISTERED');
        WHEN check_violation OR not_null_violation THEN
            PERFORM public.raise_api_error('VALIDATION_ERROR', SQLERRM);
    END;

    BEGIN
        INSERT INTO public.business_locations (
            business_id,
            name,
            street_address,
            city,
            postal_code,
            location,
            phone
        )
        VALUES (
            v_business_id,
            TRIM(COALESCE(NULLIF(TRIM(p_location_name), ''), p_name)),
            TRIM(p_street_address),
            TRIM(p_city),
            TRIM(p_postal_code),
            public.make_point(p_latitude, p_longitude),
            NULLIF(TRIM(p_location_phone), '')
        )
        RETURNING id INTO v_location_id;
    EXCEPTION
        WHEN check_violation OR not_null_violation THEN
            PERFORM public.raise_api_error('VALIDATION_ERROR', SQLERRM);
    END;

    INSERT INTO public.business_members (
        business_id,
        user_id,
        role,
        can_manage_offers,
        can_manage_reservations,
        can_confirm_pickups,
        can_view_statistics,
        can_manage_team,
        can_view_audit_logs
    )
    VALUES (
        v_business_id,
        v_user_id,
        'OWNER',
        TRUE, TRUE, TRUE, TRUE, TRUE, TRUE
    );

    PERFORM public.write_audit_log(
        v_business_id, v_location_id,
        'BUSINESS_REGISTERED', 'business', v_business_id,
        NULL, jsonb_build_object('name', TRIM(p_name))
    );

    RETURN v_business_id;
END;
$$;


-- 3. Podjetja prijavljenega uporabnika

CREATE FUNCTION public.get_my_businesses()
RETURNS TABLE (
    business_id UUID,
    business_name TEXT,
    logo_path TEXT,
    verification_status public.business_verification_status,
    rejection_reason TEXT,
    is_active BOOLEAN,
    role public.business_member_role,
    can_manage_offers BOOLEAN,
    can_manage_reservations BOOLEAN,
    can_confirm_pickups BOOLEAN,
    can_view_statistics BOOLEAN,
    can_manage_team BOOLEAN,
    can_view_audit_logs BOOLEAN,
    location_id UUID,
    location_name TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        b.id,
        b.name,
        b.logo_path,
        b.verification_status,
        b.rejection_reason,
        b.is_active,
        m.role,
        m.role = 'OWNER' OR m.can_manage_offers,
        m.role = 'OWNER' OR m.can_manage_reservations,
        m.role = 'OWNER' OR m.can_confirm_pickups,
        m.role = 'OWNER' OR m.can_view_statistics,
        m.role = 'OWNER' OR m.can_manage_team,
        m.role = 'OWNER' OR m.can_view_audit_logs,
        loc.id,
        loc.name
    FROM public.business_members AS m
    JOIN public.businesses AS b
        ON b.id = m.business_id
    LEFT JOIN LATERAL (
        SELECT l.id, l.name
        FROM public.business_locations AS l
        WHERE l.business_id = b.id
        ORDER BY l.is_active DESC, l.created_at, l.id
        LIMIT 1
    ) AS loc ON TRUE
    WHERE m.user_id = (SELECT auth.uid())
      AND m.is_active
    ORDER BY b.name;
$$;


-- 4. Urejanje podjetja in poslovalnice
-- Uradnih podatkov (naziv, maticna in davcna stevilka) po registraciji
-- ni mogoce spreminjati. Popravek zavrnjenega podjetja ga ponovno
-- poslje v preverjanje.

CREATE FUNCTION public.update_business(
    p_business_id UUID,
    p_name TEXT,
    p_email TEXT,
    p_description TEXT DEFAULT NULL,
    p_phone TEXT DEFAULT NULL,
    p_website_url TEXT DEFAULT NULL,
    p_logo_path TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_old public.businesses;
BEGIN
    PERFORM public.require_business_owner(p_business_id);

    SELECT * INTO v_old
    FROM public.businesses
    WHERE id = p_business_id
    FOR UPDATE;

    BEGIN
        UPDATE public.businesses
        SET
            name = TRIM(p_name),
            email = LOWER(TRIM(p_email)),
            description = NULLIF(TRIM(p_description), ''),
            phone = NULLIF(TRIM(p_phone), ''),
            website_url = NULLIF(TRIM(p_website_url), ''),
            logo_path = NULLIF(TRIM(p_logo_path), ''),
            verification_status = CASE
                WHEN verification_status = 'REJECTED' THEN 'PENDING'
                ELSE verification_status
            END,
            rejection_reason = CASE
                WHEN verification_status = 'REJECTED' THEN NULL
                ELSE rejection_reason
            END
        WHERE id = p_business_id;
    EXCEPTION
        WHEN check_violation OR not_null_violation THEN
            PERFORM public.raise_api_error('VALIDATION_ERROR', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'BUSINESS_UPDATED', 'business', p_business_id,
        jsonb_build_object('name', v_old.name, 'email', v_old.email),
        jsonb_build_object('name', TRIM(p_name), 'email', LOWER(TRIM(p_email)))
    );
END;
$$;

CREATE FUNCTION public.update_business_location(
    p_location_id UUID,
    p_name TEXT,
    p_street_address TEXT,
    p_city TEXT,
    p_postal_code TEXT,
    p_latitude DOUBLE PRECISION,
    p_longitude DOUBLE PRECISION,
    p_phone TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_business_id UUID := public.location_business_id(p_location_id);
BEGIN
    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('LOCATION_NOT_FOUND');
    END IF;

    PERFORM public.require_business_owner(v_business_id);

    BEGIN
        UPDATE public.business_locations
        SET
            name = TRIM(p_name),
            street_address = TRIM(p_street_address),
            city = TRIM(p_city),
            postal_code = TRIM(p_postal_code),
            location = public.make_point(p_latitude, p_longitude),
            phone = NULLIF(TRIM(p_phone), '')
        WHERE id = p_location_id;
    EXCEPTION
        WHEN check_violation OR not_null_violation THEN
            PERFORM public.raise_api_error('VALIDATION_ERROR', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        v_business_id, p_location_id,
        'LOCATION_UPDATED', 'business_location', p_location_id
    );
END;
$$;

-- p_hours: [{"day_of_week": 1, "opens_at": "08:00", "closes_at": "19:00"}, ...]
-- Obstojeci odpiralni casi poslovalnice se v celoti zamenjajo.
CREATE FUNCTION public.set_opening_hours(
    p_location_id UUID,
    p_hours JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_business_id UUID := public.location_business_id(p_location_id);
BEGIN
    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('LOCATION_NOT_FOUND');
    END IF;

    PERFORM public.require_business_owner(v_business_id);

    IF p_hours IS NULL OR jsonb_typeof(p_hours) <> 'array' THEN
        PERFORM public.raise_api_error('INVALID_OPENING_HOURS', 'Expected a JSON array.');
    END IF;

    DELETE FROM public.business_opening_hours
    WHERE business_location_id = p_location_id;

    BEGIN
        INSERT INTO public.business_opening_hours (
            business_location_id,
            day_of_week,
            opens_at,
            closes_at
        )
        SELECT
            p_location_id,
            (h ->> 'day_of_week')::SMALLINT,
            (h ->> 'opens_at')::TIME,
            (h ->> 'closes_at')::TIME
        FROM jsonb_array_elements(p_hours) AS h;
    EXCEPTION
        WHEN check_violation OR not_null_violation OR unique_violation
             OR invalid_datetime_format OR invalid_text_representation
             OR datetime_field_overflow
        THEN
            PERFORM public.raise_api_error('INVALID_OPENING_HOURS', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        v_business_id, p_location_id,
        'OPENING_HOURS_UPDATED', 'business_location', p_location_id,
        NULL, jsonb_build_object('hours', p_hours)
    );
END;
$$;


-- 5. Povabila zaposlenim
-- Funkcija vrne zeton povabila samo enkrat; v bazi je shranjen
-- le njegov SHA-256 povzetek. Posiljanje e-poste bo dodano pozneje.

CREATE FUNCTION public.invite_employee(
    p_business_id UUID,
    p_email TEXT,
    p_can_manage_offers BOOLEAN DEFAULT FALSE,
    p_can_manage_reservations BOOLEAN DEFAULT FALSE,
    p_can_confirm_pickups BOOLEAN DEFAULT TRUE,
    p_can_view_statistics BOOLEAN DEFAULT FALSE,
    p_can_manage_team BOOLEAN DEFAULT FALSE,
    p_can_view_audit_logs BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
    invitation_id UUID,
    token TEXT,
    expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    v_email TEXT := LOWER(TRIM(p_email));
    v_token TEXT := 'BDINV-' || encode(extensions.gen_random_bytes(24), 'hex');
    v_invitation_id UUID;
    v_expires_at TIMESTAMPTZ;
BEGIN
    PERFORM public.require_business_permission(p_business_id, 'can_manage_team');

    PERFORM public.assert_can_grant_permissions(
        p_business_id,
        p_can_manage_offers, p_can_manage_reservations, p_can_confirm_pickups,
        p_can_view_statistics, p_can_manage_team, p_can_view_audit_logs
    );

    IF v_email IS NULL OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        PERFORM public.raise_api_error('INVALID_EMAIL');
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.business_members AS m
        JOIN auth.users AS u
            ON u.id = m.user_id
        WHERE m.business_id = p_business_id
          AND m.is_active
          AND LOWER(u.email) = v_email
    ) THEN
        PERFORM public.raise_api_error('ALREADY_MEMBER');
    END IF;

    -- Ponovno povabilo nadomesti obstojece aktivno povabilo.
    UPDATE public.business_invitations
    SET status = 'REVOKED', revoked_at = NOW()
    WHERE business_id = p_business_id
      AND email = v_email
      AND status = 'PENDING';

    INSERT INTO public.business_invitations (
        business_id,
        invited_by,
        email,
        token_hash,
        can_manage_offers,
        can_manage_reservations,
        can_confirm_pickups,
        can_view_statistics,
        can_manage_team,
        can_view_audit_logs
    )
    VALUES (
        p_business_id,
        (SELECT auth.uid()),
        v_email,
        public.hash_token(v_token),
        COALESCE(p_can_manage_offers, FALSE),
        COALESCE(p_can_manage_reservations, FALSE),
        COALESCE(p_can_confirm_pickups, FALSE),
        COALESCE(p_can_view_statistics, FALSE),
        COALESCE(p_can_manage_team, FALSE),
        COALESCE(p_can_view_audit_logs, FALSE)
    )
    RETURNING business_invitations.id, business_invitations.expires_at
    INTO v_invitation_id, v_expires_at;

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'EMPLOYEE_INVITED', 'business_invitation', v_invitation_id,
        NULL, jsonb_build_object('email', v_email)
    );

    RETURN QUERY SELECT v_invitation_id, v_token, v_expires_at;
END;
$$;

CREATE FUNCTION public.accept_invitation(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := public.require_user();
    v_user_email TEXT;
    v_invitation public.business_invitations;
BEGIN
    SELECT * INTO v_invitation
    FROM public.business_invitations
    WHERE token_hash = public.hash_token(TRIM(p_token))
    FOR UPDATE;

    IF NOT FOUND OR v_invitation.status IN ('REVOKED', 'ACCEPTED') THEN
        PERFORM public.raise_api_error('INVITATION_NOT_FOUND');
    END IF;

    IF v_invitation.status = 'EXPIRED' OR v_invitation.expires_at <= NOW() THEN
        UPDATE public.business_invitations
        SET status = 'EXPIRED'
        WHERE id = v_invitation.id;

        PERFORM public.raise_api_error('INVITATION_EXPIRED');
    END IF;

    SELECT LOWER(email) INTO v_user_email
    FROM auth.users
    WHERE id = v_user_id;

    IF v_user_email IS DISTINCT FROM v_invitation.email THEN
        PERFORM public.raise_api_error('INVITATION_EMAIL_MISMATCH');
    END IF;

    INSERT INTO public.business_members AS bm (
        business_id,
        user_id,
        role,
        can_manage_offers,
        can_manage_reservations,
        can_confirm_pickups,
        can_view_statistics,
        can_manage_team,
        can_view_audit_logs
    )
    VALUES (
        v_invitation.business_id,
        v_user_id,
        'EMPLOYEE',
        v_invitation.can_manage_offers,
        v_invitation.can_manage_reservations,
        v_invitation.can_confirm_pickups,
        v_invitation.can_view_statistics,
        v_invitation.can_manage_team,
        v_invitation.can_view_audit_logs
    )
    ON CONFLICT (business_id, user_id) DO UPDATE
    SET
        role = CASE
            WHEN bm.role = 'OWNER' THEN 'OWNER'::public.business_member_role
            ELSE 'EMPLOYEE'::public.business_member_role
        END,
        can_manage_offers = EXCLUDED.can_manage_offers,
        can_manage_reservations = EXCLUDED.can_manage_reservations,
        can_confirm_pickups = EXCLUDED.can_confirm_pickups,
        can_view_statistics = EXCLUDED.can_view_statistics,
        can_manage_team = EXCLUDED.can_manage_team,
        can_view_audit_logs = EXCLUDED.can_view_audit_logs,
        is_active = TRUE,
        revoked_at = NULL,
        joined_at = NOW();

    UPDATE public.business_invitations
    SET
        status = 'ACCEPTED',
        accepted_at = NOW(),
        accepted_by = v_user_id
    WHERE id = v_invitation.id;

    IF v_invitation.invited_by IS NOT NULL THEN
        PERFORM public.create_notification(
            v_invitation.invited_by,
            'INVITATION_ACCEPTED',
            'Povabilo sprejeto',
            v_user_email || ' se je pridružil(a) vaši ekipi.',
            NULL, NULL, v_invitation.business_id
        );
    END IF;

    PERFORM public.write_audit_log(
        v_invitation.business_id, NULL,
        'INVITATION_ACCEPTED', 'business_invitation', v_invitation.id
    );

    RETURN v_invitation.business_id;
END;
$$;

CREATE FUNCTION public.revoke_invitation(p_invitation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_business_id UUID;
BEGIN
    SELECT business_id INTO v_business_id
    FROM public.business_invitations
    WHERE id = p_invitation_id;

    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('INVITATION_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(v_business_id, 'can_manage_team');

    UPDATE public.business_invitations
    SET status = 'REVOKED', revoked_at = NOW()
    WHERE id = p_invitation_id
      AND status = 'PENDING';

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('INVITATION_NOT_PENDING');
    END IF;

    PERFORM public.write_audit_log(
        v_business_id, NULL,
        'INVITATION_REVOKED', 'business_invitation', p_invitation_id
    );
END;
$$;

-- Pregled povabil za clane s pooblastilom za upravljanje ekipe.
GRANT SELECT (
    id,
    business_id,
    invited_by,
    email,
    can_manage_offers,
    can_manage_reservations,
    can_confirm_pickups,
    can_view_statistics,
    can_manage_team,
    can_view_audit_logs,
    status,
    created_at,
    expires_at,
    accepted_at,
    accepted_by,
    revoked_at,
    updated_at
)
ON TABLE public.business_invitations
TO authenticated;

CREATE POLICY business_invitations_select_team_manager
ON public.business_invitations
FOR SELECT
TO authenticated
USING (
    (SELECT public.has_business_permission(business_id, 'can_manage_team'))
);


-- 6. Clani podjetja

CREATE FUNCTION public.list_business_members(p_business_id UUID)
RETURNS TABLE (
    user_id UUID,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    role public.business_member_role,
    can_manage_offers BOOLEAN,
    can_manage_reservations BOOLEAN,
    can_confirm_pickups BOOLEAN,
    can_view_statistics BOOLEAN,
    can_manage_team BOOLEAN,
    can_view_audit_logs BOOLEAN,
    is_active BOOLEAN,
    joined_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
BEGIN
    PERFORM public.require_business_permission(p_business_id, 'can_manage_team');

    RETURN QUERY
    SELECT
        m.user_id,
        p.first_name,
        p.last_name,
        u.email::TEXT,
        m.role,
        m.role = 'OWNER' OR m.can_manage_offers,
        m.role = 'OWNER' OR m.can_manage_reservations,
        m.role = 'OWNER' OR m.can_confirm_pickups,
        m.role = 'OWNER' OR m.can_view_statistics,
        m.role = 'OWNER' OR m.can_manage_team,
        m.role = 'OWNER' OR m.can_view_audit_logs,
        m.is_active,
        m.joined_at,
        m.revoked_at
    FROM public.business_members AS m
    JOIN public.profiles AS p
        ON p.id = m.user_id
    LEFT JOIN auth.users AS u
        ON u.id = m.user_id
    WHERE m.business_id = p_business_id
    ORDER BY m.is_active DESC, m.role, p.first_name, p.last_name;
END;
$$;

CREATE FUNCTION public.update_member_permissions(
    p_business_id UUID,
    p_user_id UUID,
    p_can_manage_offers BOOLEAN,
    p_can_manage_reservations BOOLEAN,
    p_can_confirm_pickups BOOLEAN,
    p_can_view_statistics BOOLEAN,
    p_can_manage_team BOOLEAN,
    p_can_view_audit_logs BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_member public.business_members;
BEGIN
    PERFORM public.require_business_permission(p_business_id, 'can_manage_team');

    SELECT * INTO v_member
    FROM public.business_members
    WHERE business_id = p_business_id
      AND user_id = p_user_id
      AND is_active
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('MEMBER_NOT_FOUND');
    END IF;

    IF v_member.role = 'OWNER' THEN
        PERFORM public.raise_api_error('CANNOT_MODIFY_OWNER');
    END IF;

    PERFORM public.assert_can_grant_permissions(
        p_business_id,
        p_can_manage_offers, p_can_manage_reservations, p_can_confirm_pickups,
        p_can_view_statistics, p_can_manage_team, p_can_view_audit_logs
    );

    UPDATE public.business_members
    SET
        can_manage_offers = COALESCE(p_can_manage_offers, FALSE),
        can_manage_reservations = COALESCE(p_can_manage_reservations, FALSE),
        can_confirm_pickups = COALESCE(p_can_confirm_pickups, FALSE),
        can_view_statistics = COALESCE(p_can_view_statistics, FALSE),
        can_manage_team = COALESCE(p_can_manage_team, FALSE),
        can_view_audit_logs = COALESCE(p_can_view_audit_logs, FALSE)
    WHERE id = v_member.id;

    PERFORM public.create_notification(
        p_user_id,
        'PERMISSIONS_CHANGED',
        'Spremenjena pooblastila',
        'Vaša pooblastila v podjetju so bila posodobljena.',
        NULL, NULL, p_business_id
    );

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'MEMBER_PERMISSIONS_UPDATED', 'business_member', v_member.id,
        to_jsonb(v_member) - 'updated_at',
        jsonb_build_object(
            'can_manage_offers', p_can_manage_offers,
            'can_manage_reservations', p_can_manage_reservations,
            'can_confirm_pickups', p_can_confirm_pickups,
            'can_view_statistics', p_can_view_statistics,
            'can_manage_team', p_can_manage_team,
            'can_view_audit_logs', p_can_view_audit_logs
        )
    );
END;
$$;

CREATE FUNCTION public.revoke_member(
    p_business_id UUID,
    p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_member public.business_members;
BEGIN
    PERFORM public.require_business_permission(p_business_id, 'can_manage_team');

    SELECT * INTO v_member
    FROM public.business_members
    WHERE business_id = p_business_id
      AND user_id = p_user_id
      AND is_active
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('MEMBER_NOT_FOUND');
    END IF;

    IF v_member.role = 'OWNER' THEN
        PERFORM public.raise_api_error('CANNOT_MODIFY_OWNER');
    END IF;

    UPDATE public.business_members
    SET is_active = FALSE, revoked_at = NOW()
    WHERE id = v_member.id;

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'MEMBER_REVOKED', 'business_member', v_member.id
    );
END;
$$;


-- 7. Administracija: preverjanje podjetij

CREATE FUNCTION public.admin_verify_business(p_business_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_name TEXT;
BEGIN
    PERFORM public.require_platform_admin();

    UPDATE public.businesses
    SET
        verification_status = 'VERIFIED',
        verified_by = (SELECT auth.uid()),
        verified_at = NOW(),
        rejection_reason = NULL
    WHERE id = p_business_id
    RETURNING name INTO v_name;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('BUSINESS_NOT_FOUND');
    END IF;

    PERFORM public.notify_business_members(
        p_business_id, 'can_manage_team',
        'BUSINESS_VERIFIED',
        'Podjetje je potrjeno',
        'Podjetje ' || v_name || ' je potrjeno. Zdaj lahko objavljate ponudbe.'
    );

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'BUSINESS_VERIFIED', 'business', p_business_id
    );
END;
$$;

CREATE FUNCTION public.admin_reject_business(
    p_business_id UUID,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_name TEXT;
BEGIN
    PERFORM public.require_platform_admin();

    IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
        PERFORM public.raise_api_error('REASON_REQUIRED');
    END IF;

    UPDATE public.businesses
    SET
        verification_status = 'REJECTED',
        verified_by = (SELECT auth.uid()),
        verified_at = NULL,
        rejection_reason = TRIM(p_reason)
    WHERE id = p_business_id
    RETURNING name INTO v_name;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('BUSINESS_NOT_FOUND');
    END IF;

    PERFORM public.notify_business_members(
        p_business_id, 'can_manage_team',
        'BUSINESS_REJECTED',
        'Podjetje ni bilo potrjeno',
        'Razlog: ' || TRIM(p_reason)
    );

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'BUSINESS_REJECTED', 'business', p_business_id,
        NULL, jsonb_build_object('reason', TRIM(p_reason))
    );
END;
$$;


-- 8. Pravice izvajanja

REVOKE EXECUTE ON FUNCTION
    public.register_business(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT),
    public.get_my_businesses(),
    public.update_business(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT),
    public.update_business_location(UUID, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT),
    public.set_opening_hours(UUID, JSONB),
    public.invite_employee(UUID, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN),
    public.accept_invitation(TEXT),
    public.revoke_invitation(UUID),
    public.list_business_members(UUID),
    public.update_member_permissions(UUID, UUID, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN),
    public.revoke_member(UUID, UUID),
    public.admin_verify_business(UUID),
    public.admin_reject_business(UUID, TEXT)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
    public.register_business(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT),
    public.get_my_businesses(),
    public.update_business(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT),
    public.update_business_location(UUID, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT),
    public.set_opening_hours(UUID, JSONB),
    public.invite_employee(UUID, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN),
    public.accept_invitation(TEXT),
    public.revoke_invitation(UUID),
    public.list_business_members(UUID),
    public.update_member_permissions(UUID, UUID, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN),
    public.revoke_member(UUID, UUID),
    public.admin_verify_business(UUID),
    public.admin_reject_business(UUID, TEXT)
TO authenticated;
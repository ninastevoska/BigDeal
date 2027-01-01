-- ============================================================
-- BigDeal: povabila zaposlenim znotraj aplikacije
-- ============================================================

-- 1. Posiljanje povabila registriranemu uporabniku

CREATE FUNCTION public.invite_team_member(
    p_business_id UUID,
    p_user_id UUID,
    p_can_manage_offers BOOLEAN DEFAULT FALSE,
    p_can_manage_reservations BOOLEAN DEFAULT FALSE,
    p_can_confirm_pickups BOOLEAN DEFAULT TRUE,
    p_can_view_statistics BOOLEAN DEFAULT FALSE,
    p_can_manage_team BOOLEAN DEFAULT FALSE,
    p_can_view_audit_logs BOOLEAN DEFAULT FALSE
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_email TEXT;
    v_business_name TEXT;
    v_invitation_id UUID;
BEGIN
    PERFORM public.require_business_permission(
        p_business_id,
        'can_manage_team'
    );

    IF p_user_id = (SELECT auth.uid()) THEN
        PERFORM public.raise_api_error('CANNOT_INVITE_SELF');
    END IF;

    SELECT LOWER(u.email)
    INTO v_email
    FROM auth.users AS u
    JOIN public.profiles AS p
        ON p.id = u.id
    WHERE u.id = p_user_id
      AND u.email_confirmed_at IS NOT NULL;

    IF v_email IS NULL THEN
        PERFORM public.raise_api_error('USER_NOT_FOUND');
    END IF;

    SELECT b.name
    INTO v_business_name
    FROM public.businesses AS b
    WHERE b.id = p_business_id;

    -- Ponovno uporabimo obstojeco poslovno logiko.
    -- Zeton za povabilo ostane na zaledju.

    SELECT i.invitation_id
    INTO v_invitation_id
    FROM public.invite_employee(
        p_business_id,
        v_email,
        p_can_manage_offers,
        p_can_manage_reservations,
        p_can_confirm_pickups,
        p_can_view_statistics,
        p_can_manage_team,
        p_can_view_audit_logs
    ) AS i;

    UPDATE public.business_invitations
    SET recipient_user_id = p_user_id
    WHERE id = v_invitation_id;

    -- Enotno obvestilo s povezavo do konkretnega povabila.

    INSERT INTO public.notifications (
        user_id,
        type,
        title,
        body,
        business_id,
        metadata,
        deduplication_key
    )
    VALUES (
        p_user_id,
        'INVITATION_RECEIVED',
        'Novo poslovno povabilo',
        'Podjetje ' || v_business_name ||
            ' te je povabilo k sodelovanju.',
        p_business_id,
        jsonb_build_object(
            'invitation_id', v_invitation_id
        ),
        'team-invitation:' || v_invitation_id::TEXT
    )
    ON CONFLICT (user_id, deduplication_key)
    DO NOTHING;

    RETURN v_invitation_id;
END;
$$;


-- 2. Pregled lastnih prejetih povabil

CREATE FUNCTION public.get_my_team_invitations()
RETURNS TABLE (
    invitation_id UUID,
    business_id UUID,
    business_name TEXT,
    business_logo_path TEXT,
    status public.business_invitation_status,
    can_manage_offers BOOLEAN,
    can_manage_reservations BOOLEAN,
    can_confirm_pickups BOOLEAN,
    can_view_statistics BOOLEAN,
    can_manage_team BOOLEAN,
    can_view_audit_logs BOOLEAN,
    created_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := public.require_user();
BEGIN
    RETURN QUERY
    SELECT
        i.id,
        i.business_id,
        b.name,
        b.logo_path,

        CASE
            WHEN i.status = 'PENDING'
                 AND i.expires_at <= NOW()
            THEN 'EXPIRED'::public.business_invitation_status
            ELSE i.status
        END,

        i.can_manage_offers,
        i.can_manage_reservations,
        i.can_confirm_pickups,
        i.can_view_statistics,
        i.can_manage_team,
        i.can_view_audit_logs,
        i.created_at,
        i.expires_at

    FROM public.business_invitations AS i
    JOIN public.businesses AS b
        ON b.id = i.business_id
    JOIN auth.users AS u
        ON u.id = i.recipient_user_id

    WHERE i.recipient_user_id = v_user_id
      AND u.email_confirmed_at IS NOT NULL
      AND LOWER(u.email) = i.email

    ORDER BY
        i.created_at DESC;
END;
$$;


-- 3. Sprejetje ali zavrnitev povabila

CREATE FUNCTION public.respond_to_team_invitation(
    p_invitation_id UUID,
    p_accept BOOLEAN
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := public.require_user();
    v_invitation public.business_invitations;
    v_inviter public.business_members;
    v_membership_id UUID;
    v_user_email TEXT;
BEGIN
    IF p_accept IS NULL THEN
        PERFORM public.raise_api_error('VALIDATION_ERROR');
    END IF;

    -- Zaklep preprecuje socasni sprejem istega povabila.

    SELECT i.*
    INTO v_invitation
    FROM public.business_invitations AS i
    WHERE i.id = p_invitation_id
      AND i.recipient_user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('INVITATION_NOT_FOUND');
    END IF;

    SELECT LOWER(u.email)
    INTO v_user_email
    FROM auth.users AS u
    WHERE u.id = v_user_id
      AND u.email_confirmed_at IS NOT NULL;

    IF v_user_email IS DISTINCT FROM v_invitation.email THEN
        PERFORM public.raise_api_error(
            'INVITATION_EMAIL_MISMATCH'
        );
    END IF;

    IF v_invitation.status = 'EXPIRED'
       OR v_invitation.expires_at <= NOW() THEN
        PERFORM public.raise_api_error('INVITATION_EXPIRED');
    END IF;

    IF v_invitation.status <> 'PENDING' THEN
        PERFORM public.raise_api_error(
            'INVITATION_NOT_PENDING'
        );
    END IF;


    -- 3a. Zavrnitev povabila

    IF NOT p_accept THEN

        UPDATE public.business_invitations
        SET status = 'DECLINED'
        WHERE id = p_invitation_id;

        PERFORM public.write_audit_log(
            v_invitation.business_id,
            NULL,
            'INVITATION_DECLINED',
            'business_invitation',
            p_invitation_id
        );

        RETURN v_invitation.business_id;
    END IF;


    -- 3b. Preverjanje trenutnih pravic posiljatelja
    --
    -- Posiljatelj mora se vedno imeti aktivno clanstvo
    -- in pravico do dodelitve zahtevanih pooblastil.

    SELECT m.*
    INTO v_inviter
    FROM public.business_members AS m
    WHERE m.business_id = v_invitation.business_id
      AND m.user_id = v_invitation.invited_by
      AND m.is_active
    FOR SHARE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error(
            'INVITATION_NO_LONGER_VALID'
        );
    END IF;

    IF v_inviter.role <> 'OWNER' THEN

        IF NOT v_inviter.can_manage_team

           OR (
               v_invitation.can_manage_offers
               AND NOT v_inviter.can_manage_offers
           )

           OR (
               v_invitation.can_manage_reservations
               AND NOT v_inviter.can_manage_reservations
           )

           OR (
               v_invitation.can_confirm_pickups
               AND NOT v_inviter.can_confirm_pickups
           )

           OR (
               v_invitation.can_view_statistics
               AND NOT v_inviter.can_view_statistics
           )

           OR (
               v_invitation.can_manage_team
               AND NOT v_inviter.can_manage_team
           )

           OR (
               v_invitation.can_view_audit_logs
               AND NOT v_inviter.can_view_audit_logs
           )

        THEN
            PERFORM public.raise_api_error(
                'INVITATION_NO_LONGER_VALID'
            );
        END IF;

    END IF;


    -- 3c. Ustvarjanje oziroma ponovna aktivacija clanstva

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
    ON CONFLICT (business_id, user_id)
    DO UPDATE SET
        role = 'EMPLOYEE',
        can_manage_offers = EXCLUDED.can_manage_offers,
        can_manage_reservations = EXCLUDED.can_manage_reservations,
        can_confirm_pickups = EXCLUDED.can_confirm_pickups,
        can_view_statistics = EXCLUDED.can_view_statistics,
        can_manage_team = EXCLUDED.can_manage_team,
        can_view_audit_logs = EXCLUDED.can_view_audit_logs,
        is_active = TRUE,
        revoked_at = NULL,
        joined_at = NOW()

    -- Obstojecega aktivnega clanstva ali lastnika
    -- ne smemo prepisati s povabilom.

    WHERE NOT bm.is_active
      AND bm.role <> 'OWNER'

    RETURNING bm.id INTO v_membership_id;

    IF v_membership_id IS NULL THEN
        PERFORM public.raise_api_error('ALREADY_MEMBER');
    END IF;


    -- 3d. Zakljucek povabila

    UPDATE public.business_invitations
    SET
        status = 'ACCEPTED',
        accepted_at = NOW(),
        accepted_by = v_user_id
    WHERE id = p_invitation_id;


    -- Posiljatelj prejme obvestilo o sprejetju.

    IF v_invitation.invited_by IS NOT NULL THEN

        PERFORM public.create_notification(
            v_invitation.invited_by,
            'INVITATION_ACCEPTED',
            'Povabilo sprejeto',
            v_user_email || ' se je pridružil(a) vaši ekipi.',
            NULL,
            NULL,
            v_invitation.business_id,
            'team-invitation-accepted:' ||
                p_invitation_id::TEXT
        );

    END IF;

    PERFORM public.write_audit_log(
        v_invitation.business_id,
        NULL,
        'INVITATION_ACCEPTED',
        'business_invitation',
        p_invitation_id
    );

    RETURN v_invitation.business_id;
END;
$$;


-- 4. Omejitev dostopa do funkcij

REVOKE EXECUTE ON FUNCTION
    public.invite_team_member(
        UUID, UUID,
        BOOLEAN, BOOLEAN, BOOLEAN,
        BOOLEAN, BOOLEAN, BOOLEAN
    ),
    public.get_my_team_invitations(),
    public.respond_to_team_invitation(UUID, BOOLEAN)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.invite_team_member(
        UUID, UUID,
        BOOLEAN, BOOLEAN, BOOLEAN,
        BOOLEAN, BOOLEAN, BOOLEAN
    ),
    public.get_my_team_invitations(),
    public.respond_to_team_invitation(UUID, BOOLEAN)
TO authenticated;
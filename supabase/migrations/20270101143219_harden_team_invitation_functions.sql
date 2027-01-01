-- ============================================================
-- BigDeal: dodatna zaščita poslovnih povabil (#55)
-- ============================================================

-- Preprečimo zamenjavo povabila, ki vsebuje pooblastila,
-- katerih trenutni uporabnik nima.

CREATE OR REPLACE FUNCTION public.invite_employee(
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
    v_token TEXT := 'BDINV-' || encode(
        extensions.gen_random_bytes(24), 'hex'
    );
    v_invitation_id UUID;
    v_expires_at TIMESTAMPTZ;
    v_previous_invitation public.business_invitations;
BEGIN
    PERFORM public.require_business_permission(
        p_business_id, 'can_manage_team'
    );

    PERFORM public.assert_can_grant_permissions(
        p_business_id,
        p_can_manage_offers,
        p_can_manage_reservations,
        p_can_confirm_pickups,
        p_can_view_statistics,
        p_can_manage_team,
        p_can_view_audit_logs
    );

    IF v_email IS NULL
       OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    THEN
        PERFORM public.raise_api_error('INVALID_EMAIL');
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.business_members AS m
        JOIN auth.users AS u ON u.id = m.user_id
        WHERE m.business_id = p_business_id
          AND m.is_active
          AND LOWER(u.email) = v_email
    ) THEN
        PERFORM public.raise_api_error('ALREADY_MEMBER');
    END IF;

    -- Poiščemo in zaklenemo obstoječe čakajoče povabilo.

    SELECT * INTO v_previous_invitation
    FROM public.business_invitations
    WHERE business_id = p_business_id
      AND email = v_email
      AND status = 'PENDING'
    FOR UPDATE;

    IF FOUND THEN

        IF v_previous_invitation.expires_at <= NOW() THEN

            UPDATE public.business_invitations
            SET status = 'EXPIRED'
            WHERE id = v_previous_invitation.id;

        ELSE

            -- Veljavnega povabila ne more nadomestiti
            -- uporabnik z nezadostnimi pooblastili.

            PERFORM public.assert_can_grant_permissions(
                p_business_id,
                v_previous_invitation.can_manage_offers,
                v_previous_invitation.can_manage_reservations,
                v_previous_invitation.can_confirm_pickups,
                v_previous_invitation.can_view_statistics,
                v_previous_invitation.can_manage_team,
                v_previous_invitation.can_view_audit_logs
            );

            UPDATE public.business_invitations
            SET
                status = 'REVOKED',
                revoked_at = NOW()
            WHERE id = v_previous_invitation.id;

        END IF;

    END IF;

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
    RETURNING
        business_invitations.id,
        business_invitations.expires_at
    INTO v_invitation_id, v_expires_at;

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'EMPLOYEE_INVITED',
        'business_invitation',
        v_invitation_id,
        NULL,
        jsonb_build_object('email', v_email)
    );

    RETURN QUERY
        SELECT v_invitation_id, v_token, v_expires_at;
END;
$$;


-- Stari način sprejemanja povabila prek žetona
-- uporablja enako varnostno logiko kot povabila v aplikaciji.

CREATE OR REPLACE FUNCTION public.accept_invitation(
    p_token TEXT
)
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

    IF NOT FOUND
       OR v_invitation.status IN (
           'REVOKED', 'ACCEPTED', 'DECLINED'
       )
    THEN
        PERFORM public.raise_api_error('INVITATION_NOT_FOUND');
    END IF;

    IF v_invitation.status = 'EXPIRED'
       OR v_invitation.expires_at <= NOW()
    THEN
        PERFORM public.raise_api_error('INVITATION_EXPIRED');
    END IF;

    SELECT LOWER(email) INTO v_user_email
    FROM auth.users
    WHERE id = v_user_id
      AND email_confirmed_at IS NOT NULL;

    IF v_user_email IS DISTINCT FROM v_invitation.email
       OR (
           v_invitation.recipient_user_id IS NOT NULL
           AND v_invitation.recipient_user_id <> v_user_id
       )
    THEN
        PERFORM public.raise_api_error(
            'INVITATION_EMAIL_MISMATCH'
        );
    END IF;

    -- Starejša povabila še nimajo povezanega ID-ja prejemnika.

    IF v_invitation.recipient_user_id IS NULL THEN
        UPDATE public.business_invitations
        SET recipient_user_id = v_user_id
        WHERE id = v_invitation.id;
    END IF;

    -- Ponovno uporabimo obstoječo varnostno logiko.

    PERFORM public.respond_to_team_invitation(
        v_invitation.id, TRUE
    );

    RETURN v_invitation.business_id;
END;
$$;
-- ============================================================
-- BigDeal: dodatna zaščita upravljanja ekipe (#55)
-- ============================================================

-- Preverjanje, ali sme trenutni uporabnik upravljati člana ekipe.

CREATE FUNCTION public.require_manageable_team_member(
    p_business_id UUID,
    p_user_id UUID
)
RETURNS public.business_members
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_member public.business_members;
BEGIN
    PERFORM public.require_business_permission(
        p_business_id, 'can_manage_team'
    );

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

    IF p_user_id = (SELECT auth.uid()) THEN
        PERFORM public.raise_api_error('CANNOT_MODIFY_SELF');
    END IF;

    -- Uporabnik mora imeti vsa trenutna pooblastila ciljnega člana.
    PERFORM public.assert_can_grant_permissions(
        p_business_id,
        v_member.can_manage_offers,
        v_member.can_manage_reservations,
        v_member.can_confirm_pickups,
        v_member.can_view_statistics,
        v_member.can_manage_team,
        v_member.can_view_audit_logs
    );

    RETURN v_member;
END;
$$;

-- Interna funkcija ni neposredno dostopna prek API-ja.

REVOKE EXECUTE ON FUNCTION
    public.require_manageable_team_member(UUID, UUID)
FROM PUBLIC, anon, authenticated;


-- 1. Spreminjanje pooblastil zaposlenega.

CREATE OR REPLACE FUNCTION public.update_member_permissions(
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
    v_member := public.require_manageable_team_member(
        p_business_id, p_user_id
    );

    -- Tudi nova pooblastila morajo biti podmnožica lastnih.

    PERFORM public.assert_can_grant_permissions(
        p_business_id,
        p_can_manage_offers,
        p_can_manage_reservations,
        p_can_confirm_pickups,
        p_can_view_statistics,
        p_can_manage_team,
        p_can_view_audit_logs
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
        'MEMBER_PERMISSIONS_UPDATED',
        'business_member', v_member.id,
        to_jsonb(v_member) - 'updated_at',
        jsonb_build_object(
            'can_manage_offers', COALESCE(p_can_manage_offers, FALSE),
            'can_manage_reservations', COALESCE(p_can_manage_reservations, FALSE),
            'can_confirm_pickups', COALESCE(p_can_confirm_pickups, FALSE),
            'can_view_statistics', COALESCE(p_can_view_statistics, FALSE),
            'can_manage_team', COALESCE(p_can_manage_team, FALSE),
            'can_view_audit_logs', COALESCE(p_can_view_audit_logs, FALSE)
        )
    );
END;
$$;


-- 2. Odvzem poslovnega dostopa zaposlenemu.

CREATE OR REPLACE FUNCTION public.revoke_member(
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
    v_member := public.require_manageable_team_member(
        p_business_id, p_user_id
    );

    UPDATE public.business_members
    SET
        is_active = FALSE,
        revoked_at = NOW()
    WHERE id = v_member.id;

    PERFORM public.write_audit_log(
        p_business_id, NULL,
        'MEMBER_REVOKED',
        'business_member', v_member.id
    );
END;
$$;


-- 3. Preklic poslovnega povabila.

CREATE OR REPLACE FUNCTION public.revoke_invitation(
    p_invitation_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_invitation public.business_invitations;
BEGIN
    SELECT * INTO v_invitation
    FROM public.business_invitations
    WHERE id = p_invitation_id
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('INVITATION_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(
        v_invitation.business_id,
        'can_manage_team'
    );

    IF v_invitation.status <> 'PENDING' THEN
        PERFORM public.raise_api_error('INVITATION_NOT_PENDING');
    END IF;

    IF v_invitation.expires_at <= NOW() THEN
        PERFORM public.raise_api_error('INVITATION_EXPIRED');
    END IF;

    PERFORM public.assert_can_grant_permissions(
        v_invitation.business_id,
        v_invitation.can_manage_offers,
        v_invitation.can_manage_reservations,
        v_invitation.can_confirm_pickups,
        v_invitation.can_view_statistics,
        v_invitation.can_manage_team,
        v_invitation.can_view_audit_logs
    );

    UPDATE public.business_invitations
    SET
        status = 'REVOKED',
        revoked_at = NOW()
    WHERE id = p_invitation_id;

    PERFORM public.write_audit_log(
        v_invitation.business_id, NULL,
        'INVITATION_REVOKED',
        'business_invitation', p_invitation_id
    );
END;
$$;
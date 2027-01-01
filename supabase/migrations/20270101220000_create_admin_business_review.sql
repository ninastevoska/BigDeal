-- ============================================================
-- BigDeal: administracija, pregled podjetij za potrditev
-- ============================================================
-- Administrator v aplikaciji vidi podjetja po stanju preverjanja
-- (čaka, potrjeno, zavrnjeno) z uradnimi podatki, prvo poslovalnico
-- in lastnikom. Potrditev in zavrnitev že obstajata
-- (admin_verify_business, admin_reject_business).

CREATE FUNCTION public.admin_get_businesses(
    p_status public.business_verification_status DEFAULT NULL
)
RETURNS TABLE (
    business_id UUID,
    name TEXT,
    legal_name TEXT,
    registration_number TEXT,
    tax_number TEXT,
    email TEXT,
    phone TEXT,
    website_url TEXT,
    verification_status public.business_verification_status,
    rejection_reason TEXT,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,
    location_name TEXT,
    street_address TEXT,
    postal_code TEXT,
    city TEXT,
    owner_first_name TEXT,
    owner_last_name TEXT,
    owner_email TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
BEGIN
    PERFORM public.require_platform_admin();

    RETURN QUERY
    SELECT
        b.id,
        b.name,
        b.legal_name,
        b.registration_number,
        b.tax_number,
        b.email,
        b.phone,
        b.website_url,
        b.verification_status,
        b.rejection_reason,
        b.is_active,
        b.created_at,
        b.verified_at,
        l.name,
        l.street_address,
        l.postal_code,
        l.city,
        p.first_name,
        p.last_name,
        u.email::TEXT
    FROM public.businesses AS b
    -- Prva poslovalnica podjetja (ob registraciji je vedno ena).
    LEFT JOIN LATERAL (
        SELECT bl.name, bl.street_address, bl.postal_code, bl.city
        FROM public.business_locations AS bl
        WHERE bl.business_id = b.id
        ORDER BY bl.created_at
        LIMIT 1
    ) AS l ON TRUE
    -- Lastnik, ki je podjetje registriral (najstarejši lastnik).
    LEFT JOIN LATERAL (
        SELECT m.user_id
        FROM public.business_members AS m
        WHERE m.business_id = b.id
          AND m.role = 'OWNER'
          AND m.revoked_at IS NULL
        ORDER BY m.joined_at
        LIMIT 1
    ) AS o ON TRUE
    LEFT JOIN public.profiles AS p
        ON p.id = o.user_id
    LEFT JOIN auth.users AS u
        ON u.id = o.user_id
    WHERE p_status IS NULL
       OR b.verification_status = p_status
    -- Najstarejše čakajoče najprej, pri ostalih najnovejše najprej.
    ORDER BY
        CASE WHEN b.verification_status = 'PENDING' THEN 0 ELSE 1 END,
        CASE WHEN b.verification_status = 'PENDING' THEN b.created_at END ASC,
        b.created_at DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_get_businesses(public.business_verification_status)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_get_businesses(public.business_verification_status)
TO authenticated;

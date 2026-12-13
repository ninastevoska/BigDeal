-- ============================================================
-- BigDeal: pomožne funkcije za nadzor dostopa in javni dostop
-- do podjetij, poslovalnic, ponudb, zaloge in terminov
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto
WITH SCHEMA extensions;


-- 1. Pomožne funkcije za preverjanje pooblastil
-- Funkcije so SECURITY DEFINER, da jih lahko uporabljajo RLS politike
-- brez rekurzivnega preverjanja politik na istih tabelah.

CREATE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.platform_admins AS a
        WHERE a.user_id = (SELECT auth.uid())
          AND a.is_active
    );
$$;

CREATE FUNCTION public.is_business_member(p_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.business_members AS m
        WHERE m.business_id = p_business_id
          AND m.user_id = (SELECT auth.uid())
          AND m.is_active
    );
$$;

-- Lastnik ima vedno vsa pooblastila.
CREATE FUNCTION public.has_business_permission(
    p_business_id UUID,
    p_permission TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.business_members AS m
        WHERE m.business_id = p_business_id
          AND m.user_id = (SELECT auth.uid())
          AND m.is_active
          AND (
              m.role = 'OWNER'
              OR CASE p_permission
                  WHEN 'can_manage_offers' THEN m.can_manage_offers
                  WHEN 'can_manage_reservations' THEN m.can_manage_reservations
                  WHEN 'can_confirm_pickups' THEN m.can_confirm_pickups
                  WHEN 'can_view_statistics' THEN m.can_view_statistics
                  WHEN 'can_manage_team' THEN m.can_manage_team
                  WHEN 'can_view_audit_logs' THEN m.can_view_audit_logs
                  ELSE FALSE
              END
          )
    );
$$;

CREATE FUNCTION public.location_business_id(p_location_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT l.business_id
    FROM public.business_locations AS l
    WHERE l.id = p_location_id;
$$;

CREATE FUNCTION public.offer_business_id(p_offer_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT l.business_id
    FROM public.offers AS o
    JOIN public.business_locations AS l
        ON l.id = o.business_location_id
    WHERE o.id = p_offer_id;
$$;


-- 2. Javna vidnost
-- Javno so vidna samo potrjena in aktivna podjetja, njihove aktivne
-- poslovalnice ter aktivne ponudbe znotraj obdobja veljavnosti.

CREATE FUNCTION public.is_business_public(p_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.businesses AS b
        WHERE b.id = p_business_id
          AND b.verification_status = 'VERIFIED'
          AND b.is_active
    );
$$;

CREATE FUNCTION public.is_location_public(p_location_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.business_locations AS l
        JOIN public.businesses AS b
            ON b.id = l.business_id
        WHERE l.id = p_location_id
          AND l.is_active
          AND b.verification_status = 'VERIFIED'
          AND b.is_active
    );
$$;

CREATE FUNCTION public.is_offer_public(p_offer_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.offers AS o
        JOIN public.business_locations AS l
            ON l.id = o.business_location_id
        JOIN public.businesses AS b
            ON b.id = l.business_id
        WHERE o.id = p_offer_id
          AND o.status = 'ACTIVE'
          AND o.valid_from <= NOW()
          AND o.valid_until > NOW()
          AND l.is_active
          AND b.verification_status = 'VERIFIED'
          AND b.is_active
    );
$$;

-- Varna pretvorba besedila v UUID (npr. za poti v Storage).
CREATE FUNCTION public.try_cast_uuid(p_value TEXT)
RETURNS UUID
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
BEGIN
    RETURN p_value::UUID;
EXCEPTION
    WHEN invalid_text_representation THEN
        RETURN NULL;
END;
$$;

-- Enoten zapis napak: sporočilo je stabilna angleška koda,
-- ki jo mobilna aplikacija preslika v slovensko besedilo.
CREATE FUNCTION public.raise_api_error(
    p_code TEXT,
    p_detail TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = p_code,
        DETAIL = COALESCE(p_detail, '');
END;
$$;

REVOKE EXECUTE ON FUNCTION
    public.is_platform_admin(),
    public.is_business_member(UUID),
    public.has_business_permission(UUID, TEXT),
    public.location_business_id(UUID),
    public.offer_business_id(UUID),
    public.is_business_public(UUID),
    public.is_location_public(UUID),
    public.is_offer_public(UUID),
    public.try_cast_uuid(TEXT),
    public.raise_api_error(TEXT, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.is_platform_admin(),
    public.is_business_member(UUID),
    public.has_business_permission(UUID, TEXT),
    public.location_business_id(UUID),
    public.offer_business_id(UUID),
    public.is_business_public(UUID),
    public.is_location_public(UUID),
    public.is_offer_public(UUID),
    public.try_cast_uuid(TEXT)
TO anon, authenticated;


-- 3. Branje podjetij

GRANT SELECT ON TABLE public.businesses
TO anon, authenticated;

CREATE POLICY businesses_select_public
ON public.businesses
FOR SELECT
TO anon, authenticated
USING (
    verification_status = 'VERIFIED'
    AND is_active
);

CREATE POLICY businesses_select_member
ON public.businesses
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_business_member(id))
);

CREATE POLICY businesses_select_admin
ON public.businesses
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_platform_admin())
);


-- 4. Branje poslovalnic in odpiralnih casov

GRANT SELECT ON TABLE
    public.business_locations,
    public.business_opening_hours
TO anon, authenticated;

CREATE POLICY business_locations_select_public
ON public.business_locations
FOR SELECT
TO anon, authenticated
USING (
    is_active
    AND (SELECT public.is_business_public(business_id))
);

CREATE POLICY business_locations_select_member
ON public.business_locations
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_business_member(business_id))
    OR (SELECT public.is_platform_admin())
);

CREATE POLICY business_opening_hours_select_public
ON public.business_opening_hours
FOR SELECT
TO anon, authenticated
USING (
    (SELECT public.is_location_public(business_location_id))
);

CREATE POLICY business_opening_hours_select_member
ON public.business_opening_hours
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_business_member(
        public.location_business_id(business_location_id)
    ))
);


-- 5. Branje ponudb, zaloge in terminov prevzema

GRANT SELECT ON TABLE
    public.offers,
    public.offer_inventory,
    public.pickup_slots
TO anon, authenticated;

CREATE POLICY offers_select_public
ON public.offers
FOR SELECT
TO anon, authenticated
USING (
    status = 'ACTIVE'
    AND valid_from <= NOW()
    AND valid_until > NOW()
    AND (SELECT public.is_location_public(business_location_id))
);

CREATE POLICY offers_select_member
ON public.offers
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_business_member(
        public.location_business_id(business_location_id)
    ))
    OR (SELECT public.is_platform_admin())
);

CREATE POLICY offer_inventory_select_public
ON public.offer_inventory
FOR SELECT
TO anon, authenticated
USING (
    (SELECT public.is_offer_public(offer_id))
);

CREATE POLICY offer_inventory_select_member
ON public.offer_inventory
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_business_member(public.offer_business_id(offer_id)))
);

CREATE POLICY pickup_slots_select_public
ON public.pickup_slots
FOR SELECT
TO anon, authenticated
USING (
    is_active
    AND ends_at > NOW()
    AND (SELECT public.is_offer_public(offer_id))
);

CREATE POLICY pickup_slots_select_member
ON public.pickup_slots
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_business_member(public.offer_business_id(offer_id)))
);


-- 6. Iskanje ponudb (seznam)
-- Parametri so neobvezni. Ce sta podani lat/lng, se izracuna
-- oddaljenost in rezultati se razvrstijo od najblizje ponudbe.

CREATE FUNCTION public.search_offers(
    p_category_slug TEXT DEFAULT NULL,
    p_type public.offer_type DEFAULT NULL,
    p_search TEXT DEFAULT NULL,
    p_latitude DOUBLE PRECISION DEFAULT NULL,
    p_longitude DOUBLE PRECISION DEFAULT NULL,
    p_radius_meters INTEGER DEFAULT NULL,
    p_business_id UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    offer_id UUID,
    type public.offer_type,
    title TEXT,
    description TEXT,
    image_path TEXT,
    original_price NUMERIC,
    discounted_price NUMERIC,
    discount_percentage NUMERIC,
    valid_from TIMESTAMPTZ,
    valid_until TIMESTAMPTZ,
    category_id UUID,
    category_slug TEXT,
    category_name TEXT,
    business_id UUID,
    business_name TEXT,
    business_logo_path TEXT,
    location_id UUID,
    location_name TEXT,
    street_address TEXT,
    city TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    distance_meters DOUBLE PRECISION,
    available_quantity INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    WITH origin AS (
        SELECT CASE
            WHEN p_latitude IS NOT NULL AND p_longitude IS NOT NULL
            THEN extensions.st_setsrid(
                extensions.st_makepoint(p_longitude, p_latitude),
                4326
            )::extensions.geography
        END AS point
    )
    SELECT
        o.id,
        o.type,
        o.title,
        o.description,
        o.image_path,
        o.original_price,
        o.discounted_price,
        o.discount_percentage,
        o.valid_from,
        o.valid_until,
        c.id,
        c.slug,
        c.name,
        b.id,
        b.name,
        b.logo_path,
        l.id,
        l.name,
        l.street_address,
        l.city,
        extensions.st_y(l.location::extensions.geometry),
        extensions.st_x(l.location::extensions.geometry),
        CASE
            WHEN origin.point IS NOT NULL
            THEN extensions.st_distance(l.location, origin.point)
        END,
        i.available_quantity
    FROM public.offers AS o
    JOIN public.categories AS c
        ON c.id = o.category_id
    JOIN public.business_locations AS l
        ON l.id = o.business_location_id
    JOIN public.businesses AS b
        ON b.id = l.business_id
    LEFT JOIN public.offer_inventory AS i
        ON i.offer_id = o.id
    CROSS JOIN origin
    WHERE o.status = 'ACTIVE'
      AND o.valid_from <= NOW()
      AND o.valid_until > NOW()
      AND l.is_active
      AND b.is_active
      AND b.verification_status = 'VERIFIED'
      AND c.is_active
      AND (p_category_slug IS NULL OR c.slug = p_category_slug)
      AND (p_type IS NULL OR o.type = p_type)
      AND (p_business_id IS NULL OR b.id = p_business_id)
      AND (
          p_search IS NULL
          OR TRIM(p_search) = ''
          OR o.title ILIKE '%' || TRIM(p_search) || '%'
          OR o.description ILIKE '%' || TRIM(p_search) || '%'
          OR b.name ILIKE '%' || TRIM(p_search) || '%'
      )
      AND (
          origin.point IS NULL
          OR p_radius_meters IS NULL
          OR extensions.st_dwithin(l.location, origin.point, p_radius_meters)
      )
    ORDER BY
        CASE
            WHEN origin.point IS NOT NULL
            THEN extensions.st_distance(l.location, origin.point)
        END ASC NULLS LAST,
        o.published_at DESC NULLS LAST,
        o.id
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;


-- 7. Poslovalnice za prikaz na zemljevidu

CREATE FUNCTION public.get_map_locations(
    p_latitude DOUBLE PRECISION,
    p_longitude DOUBLE PRECISION,
    p_radius_meters INTEGER DEFAULT 10000,
    p_category_slug TEXT DEFAULT NULL,
    p_type public.offer_type DEFAULT NULL
)
RETURNS TABLE (
    location_id UUID,
    location_name TEXT,
    business_id UUID,
    business_name TEXT,
    business_logo_path TEXT,
    street_address TEXT,
    city TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    distance_meters DOUBLE PRECISION,
    active_offer_count INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    WITH origin AS (
        SELECT extensions.st_setsrid(
            extensions.st_makepoint(p_longitude, p_latitude),
            4326
        )::extensions.geography AS point
    )
    SELECT
        l.id,
        l.name,
        b.id,
        b.name,
        b.logo_path,
        l.street_address,
        l.city,
        extensions.st_y(l.location::extensions.geometry),
        extensions.st_x(l.location::extensions.geometry),
        extensions.st_distance(l.location, origin.point),
        COUNT(o.id)::INTEGER
    FROM public.business_locations AS l
    JOIN public.businesses AS b
        ON b.id = l.business_id
    JOIN public.offers AS o
        ON o.business_location_id = l.id
    JOIN public.categories AS c
        ON c.id = o.category_id
    CROSS JOIN origin
    WHERE l.is_active
      AND b.is_active
      AND b.verification_status = 'VERIFIED'
      AND o.status = 'ACTIVE'
      AND o.valid_from <= NOW()
      AND o.valid_until > NOW()
      AND (p_category_slug IS NULL OR c.slug = p_category_slug)
      AND (p_type IS NULL OR o.type = p_type)
      AND extensions.st_dwithin(
          l.location,
          origin.point,
          LEAST(GREATEST(COALESCE(p_radius_meters, 10000), 100), 200000)
      )
    GROUP BY l.id, b.id, origin.point
    ORDER BY extensions.st_distance(l.location, origin.point);
$$;

REVOKE EXECUTE ON FUNCTION
    public.search_offers(TEXT, public.offer_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, UUID, INTEGER, INTEGER),
    public.get_map_locations(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, public.offer_type)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
    public.search_offers(TEXT, public.offer_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, UUID, INTEGER, INTEGER),
    public.get_map_locations(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, TEXT, public.offer_type)
TO anon, authenticated;
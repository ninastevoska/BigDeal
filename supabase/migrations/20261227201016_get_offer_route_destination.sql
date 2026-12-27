-- Pridobivanje koordinat poslovalnice izbrane javne ponudbe.

CREATE FUNCTION public.get_offer_route_destination(
    p_offer_id UUID
)
RETURNS TABLE (
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT
        extensions.st_y(l.location::extensions.geometry),
        extensions.st_x(l.location::extensions.geometry)
    FROM public.offers AS o
    JOIN public.business_locations AS l
        ON l.id = o.business_location_id
    WHERE o.id = p_offer_id
      AND public.is_offer_public(o.id);
$$;

REVOKE EXECUTE ON FUNCTION
    public.get_offer_route_destination(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_offer_route_destination(UUID)
TO anon, authenticated;
-- ============================================================
-- BigDeal: upravljanje fotografij ponudbe
-- ============================================================

CREATE FUNCTION public.set_offer_images(
    p_offer_id UUID,
    p_image_paths TEXT[]
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_offer public.offers;
    v_business_id UUID;
    v_image_count INTEGER;
    v_paths TEXT[];
    v_path TEXT;
    v_prefix TEXT;
BEGIN
    -- 1. Preverjanje ponudbe in dovoljenj uporabnika.
    v_business_id := public.offer_business_id(p_offer_id);

    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('OFFER_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(
        v_business_id,
        'can_manage_offers'
    );

    -- Zaklep ponudbe med urejanjem fotografij.
    SELECT *
    INTO v_offer
    FROM public.offers
    WHERE id = p_offer_id
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('OFFER_NOT_FOUND');
    END IF;

    IF v_offer.status = 'ARCHIVED' THEN
        PERFORM public.raise_api_error('OFFER_ARCHIVED');
    END IF;

    -- 2. Preverjanje števila fotografij.
    IF p_image_paths IS NULL
       OR COALESCE(array_ndims(p_image_paths), 1) <> 1
    THEN
        PERFORM public.raise_api_error(
            'VALIDATION_ERROR',
            'Invalid image list.'
        );
    END IF;

    v_paths := ARRAY(
        SELECT unnest(p_image_paths)
    );

    v_image_count := cardinality(v_paths);

    IF v_image_count > 5 THEN
        PERFORM public.raise_api_error(
            'VALIDATION_ERROR',
            'Maximum five images per offer.'
        );
    END IF;

    -- Objavljene in začasno ustavljene ponudbe
    -- morajo imeti najmanj eno fotografijo.
    IF v_image_count = 0
       AND v_offer.status IN ('ACTIVE', 'PAUSED')
    THEN
        PERFORM public.raise_api_error(
            'VALIDATION_ERROR',
            'At least one image is required.'
        );
    END IF;

    -- 3. Preverjanje poti in obstoja datotek.
    v_prefix := v_business_id::TEXT
        || '/' || p_offer_id::TEXT || '/';

    FOREACH v_path IN ARRAY v_paths
    LOOP
        IF v_path IS NULL
           OR TRIM(v_path) = ''
           OR TRIM(v_path) <> v_path
           OR NOT starts_with(v_path, v_prefix)
        THEN
            PERFORM public.raise_api_error(
                'VALIDATION_ERROR',
                'Invalid image path.'
            );
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM storage.objects
            WHERE bucket_id = 'offer-images'
              AND name = v_path
        ) THEN
            PERFORM public.raise_api_error(
                'VALIDATION_ERROR',
                'Image does not exist in storage.'
            );
        END IF;
    END LOOP;

    -- Preprečimo podvojene fotografije.
    IF (
        SELECT COUNT(DISTINCT path)
        FROM unnest(v_paths) AS images(path)
    ) <> v_image_count THEN
        PERFORM public.raise_api_error(
            'VALIDATION_ERROR',
            'Duplicate images are not allowed.'
        );
    END IF;

    -- 4. Prva fotografija postane naslovna.
    UPDATE public.offers
    SET image_path = v_paths[1]
    WHERE id = p_offer_id;

    -- 5. Posodobitev dodatnih fotografij.
    DELETE FROM public.offer_images
    WHERE offer_id = p_offer_id;

    INSERT INTO public.offer_images (
        offer_id,
        image_path,
        sort_order
    )
    SELECT
        p_offer_id,
        images.path,
        images.position::SMALLINT
    FROM unnest(v_paths)
        WITH ORDINALITY AS images(path, position)
    WHERE images.position > 1;

    PERFORM public.write_audit_log(
        v_business_id,
        v_offer.business_location_id,
        'OFFER_IMAGES_UPDATED',
        'offer',
        p_offer_id,
        NULL,
        jsonb_build_object('image_paths', v_paths)
    );
END;
$$;


-- Funkcija je dostopna samo prijavljenim uporabnikom.
REVOKE ALL ON FUNCTION
    public.set_offer_images(UUID, TEXT[])
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.set_offer_images(UUID, TEXT[])
TO authenticated;
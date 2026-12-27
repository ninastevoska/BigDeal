-- ============================================================
-- BigDeal: dodatne fotografije ponudb
-- Naslovna fotografija ostane v offers.image_path.
-- ============================================================

CREATE TABLE public.offer_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    offer_id UUID NOT NULL
        REFERENCES public.offers(id)
        ON DELETE CASCADE,

    image_path TEXT NOT NULL,

    sort_order SMALLINT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT offer_images_path_not_empty
        CHECK (char_length(TRIM(image_path)) > 0),

    CONSTRAINT offer_images_sort_order_valid
        CHECK (sort_order BETWEEN 2 AND 5),

    CONSTRAINT offer_images_unique_order
        UNIQUE (offer_id, sort_order),

    CONSTRAINT offer_images_unique_path
        UNIQUE (offer_id, image_path)
);


-- ============================================================
-- Nadzor dostopa
-- ============================================================

ALTER TABLE public.offer_images
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.offer_images
    FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.offer_images
    TO anon, authenticated;


-- Fotografije javno dostopnih ponudb lahko vidijo vsi.
CREATE POLICY offer_images_select_public
ON public.offer_images
FOR SELECT
TO anon, authenticated
USING (
    (SELECT public.is_offer_public(offer_id))
);


-- Člani podjetja in administratorji lahko vidijo tudi
-- fotografije ponudb, ki niso javno objavljene.
CREATE POLICY offer_images_select_member
ON public.offer_images
FOR SELECT
TO authenticated
USING (
    (SELECT public.is_business_member(
        public.offer_business_id(offer_id)
    ))
    OR (SELECT public.is_platform_admin())
);
-- ============================================================
-- BigDeal: shranjene ponudbe, priljubljena podjetja in interesi
-- ============================================================

-- 1. Shranjene ponudbe

CREATE TABLE public.saved_offers (
    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    offer_id UUID NOT NULL
        REFERENCES public.offers(id)
        ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, offer_id)
);


-- 2. Priljubljena podjetja

CREATE TABLE public.favorite_businesses (
    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    business_id UUID NOT NULL
        REFERENCES public.businesses(id)
        ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, business_id)
);


-- 3. Uporabniski interesi

CREATE TABLE public.user_interests (
    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    category_id UUID NOT NULL
        REFERENCES public.categories(id)
        ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, category_id)
);


-- 4. Indeksi

CREATE INDEX saved_offers_offer_id_idx
ON public.saved_offers (offer_id);

CREATE INDEX favorite_businesses_business_id_idx
ON public.favorite_businesses (business_id);

CREATE INDEX user_interests_category_id_idx
ON public.user_interests (category_id);


-- 5. Vklop Row Level Security

ALTER TABLE public.saved_offers
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.favorite_businesses
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.user_interests
ENABLE ROW LEVEL SECURITY;


-- 6. Pravice dostopa

REVOKE ALL ON TABLE
    public.saved_offers,
    public.favorite_businesses,
    public.user_interests
FROM PUBLIC, anon, authenticated;


-- Uporabniki lahko pregledujejo in odstranjujejo
-- samo lastne zapise.

GRANT SELECT, DELETE ON TABLE
    public.saved_offers,
    public.favorite_businesses,
    public.user_interests
TO authenticated;


-- 7. Politike za shranjene ponudbe

CREATE POLICY saved_offers_select_own
ON public.saved_offers
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);

CREATE POLICY saved_offers_delete_own
ON public.saved_offers
FOR DELETE
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);


-- 8. Politike za priljubljena podjetja

CREATE POLICY favorite_businesses_select_own
ON public.favorite_businesses
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);

CREATE POLICY favorite_businesses_delete_own
ON public.favorite_businesses
FOR DELETE
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);


-- 9. Politike za uporabniske interese

GRANT INSERT (user_id, category_id)
ON TABLE public.user_interests
TO authenticated;

CREATE POLICY user_interests_select_own
ON public.user_interests
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);

CREATE POLICY user_interests_insert_own
ON public.user_interests
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.categories AS c
        WHERE c.id = category_id
          AND c.is_active = TRUE
    )
);

CREATE POLICY user_interests_delete_own
ON public.user_interests
FOR DELETE
TO authenticated
USING (
    user_id = (SELECT auth.uid())
);


-- Dodajanje shranjenih ponudb in priljubljenih podjetij
-- bomo omogocili skupaj s politikami vidnosti ponudb
-- in podjetij v nadaljnji migraciji.
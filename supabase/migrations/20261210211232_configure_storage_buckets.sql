-- ============================================================
-- BigDeal: konfiguracija prostora za shranjevanje slik
-- ============================================================

-- 1. Fotografije ponudb

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'offer-images',
    'offer-images',
    FALSE,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
);


-- 2. Logotipi podjetij

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'business-logos',
    'business-logos',
    FALSE,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
);


-- 3. Profilne fotografije

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'profile-avatars',
    'profile-avatars',
    FALSE,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
);


-- Prostori so privzeto zasebni.
-- Politike dostopa bomo dodali pri implementaciji
-- pripadajocih funkcionalnosti.
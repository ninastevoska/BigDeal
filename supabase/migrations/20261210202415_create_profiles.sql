-- ============================================================
-- BigDeal: uporabniski profili
-- ============================================================

-- 1. Ustvarjanje tabele uporabniskih profilov

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL DEFAULT '',
    last_name TEXT NOT NULL DEFAULT '',
    phone TEXT,
    avatar_path TEXT,
    personalization_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT profiles_first_name_length
        CHECK (char_length(first_name) <= 100),

    CONSTRAINT profiles_last_name_length
        CHECK (char_length(last_name) <= 100),

    CONSTRAINT profiles_phone_length
        CHECK (phone IS NULL OR char_length(phone) <= 30)
);


-- 2. Samodejno posodabljanje atributa updated_at

CREATE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 3. Samodejno ustvarjanje profila ob registraciji

CREATE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        first_name,
        last_name
    )
    VALUES (
        NEW.id,
        LEFT(TRIM(COALESCE(
            NEW.raw_user_meta_data ->> 'first_name', ''
        )), 100),
        LEFT(TRIM(COALESCE(
            NEW.raw_user_meta_data ->> 'last_name', ''
        )), 100)
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


-- 4. Ustvarjanje profilov za morebitne obstojece uporabnike

INSERT INTO public.profiles (
    id,
    first_name,
    last_name
)
SELECT
    id,
    LEFT(TRIM(COALESCE(
        raw_user_meta_data ->> 'first_name', ''
    )), 100),
    LEFT(TRIM(COALESCE(
        raw_user_meta_data ->> 'last_name', ''
    )), 100)
FROM auth.users
ON CONFLICT (id) DO NOTHING;


-- 5. Omejevanje neposrednega izvajanja funkcij

REVOKE EXECUTE ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.set_updated_at()
FROM PUBLIC, anon, authenticated;


-- 6. Vklop Row Level Security

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;


-- 7. Dodeljevanje pravic dostopa

REVOKE ALL ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.profiles
TO authenticated;

GRANT UPDATE (
    first_name,
    last_name,
    phone,
    avatar_path,
    personalization_enabled
)
ON TABLE public.profiles
TO authenticated;


-- 8. Uporabnik lahko pregleduje samo svoj profil

CREATE POLICY profiles_select_own
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = (SELECT auth.uid())
);


-- 9. Uporabnik lahko ureja samo svoj profil

CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
TO authenticated
USING (
    id = (SELECT auth.uid())
)
WITH CHECK (
    id = (SELECT auth.uid())
);
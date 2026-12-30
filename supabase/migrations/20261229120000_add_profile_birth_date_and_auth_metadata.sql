-- ============================================================
-- BigDeal: urejanje uporabniškega profila in podatki ob prijavi
-- ============================================================
-- Profil dobi datum rojstva. Baza sama preveri imena in datum,
-- zato pravila veljajo tudi za neposredne posodobitve tabele.
-- Ob prvi prijavi z Google računom profil izpolnimo s podatki,
-- ki jih vrne Google (given_name, family_name, full_name).


-- 1. Datum rojstva

ALTER TABLE public.profiles
ADD COLUMN birth_date DATE;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_birth_date_range
CHECK (
    birth_date IS NULL
    OR birth_date >= DATE '1900-01-01'
);

COMMENT ON COLUMN public.profiles.birth_date IS
    'Neobvezen datum rojstva uporabnika. Ne sme biti v prihodnosti.';


-- 2. Preverjanje in čiščenje podatkov profila
--
-- Datuma v prihodnosti ne moremo zapisati v CHECK omejitev,
-- ker se current_date spreminja. Zato ga preverimo v sprožilcu.

CREATE FUNCTION public.validate_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.first_name := btrim(COALESCE(NEW.first_name, ''));
    NEW.last_name := btrim(COALESCE(NEW.last_name, ''));

    IF NEW.birth_date IS NOT NULL
       AND NEW.birth_date > current_date THEN
        RAISE EXCEPTION 'INVALID_BIRTH_DATE'
            USING ERRCODE = 'P0001';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_validate
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.validate_profile();

REVOKE EXECUTE ON FUNCTION public.validate_profile()
FROM PUBLIC, anon, authenticated;


-- 3. Uporabnik lahko ureja tudi svoj datum rojstva

GRANT UPDATE (birth_date)
ON TABLE public.profiles
TO authenticated;


-- 4. Profil ob registraciji
--
-- Registracija z e-pošto pošlje first_name, last_name in
-- neobvezno birth_date. Google pošlje given_name in family_name
-- ali samo full_name oziroma name.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::JSONB);
    v_full_name TEXT := btrim(COALESCE(
        v_meta ->> 'full_name',
        v_meta ->> 'name',
        ''
    ));
    v_first_name TEXT := btrim(COALESCE(
        NULLIF(v_meta ->> 'first_name', ''),
        NULLIF(v_meta ->> 'given_name', ''),
        ''
    ));
    v_last_name TEXT := btrim(COALESCE(
        NULLIF(v_meta ->> 'last_name', ''),
        NULLIF(v_meta ->> 'family_name', ''),
        ''
    ));
    v_birth_date DATE;
BEGIN
    -- Če imamo samo polno ime, prvo besedo vzamemo za ime,
    -- ostalo za priimek.
    IF v_first_name = '' AND v_last_name = '' AND v_full_name <> '' THEN
        v_first_name := split_part(v_full_name, ' ', 1);
        v_last_name := btrim(substr(
            v_full_name,
            char_length(v_first_name) + 1
        ));
    END IF;

    -- Neveljaven datum ne sme preprečiti registracije.
    BEGIN
        v_birth_date := NULLIF(v_meta ->> 'birth_date', '')::DATE;

        IF v_birth_date < DATE '1900-01-01'
           OR v_birth_date > current_date THEN
            v_birth_date := NULL;
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            v_birth_date := NULL;
    END;

    INSERT INTO public.profiles (
        id,
        first_name,
        last_name,
        birth_date
    )
    VALUES (
        NEW.id,
        LEFT(v_first_name, 100),
        LEFT(v_last_name, 100),
        v_birth_date
    );

    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;

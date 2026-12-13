-- ============================================================
-- BigDeal: upravljanje ponudb, zaloge in terminov,
-- rezervacije, prevzemi, shranjene ponudbe in slike
-- ============================================================

-- 1. Upravljanje ponudb
-- Nova ponudba je vedno osnutek (DRAFT). Objava poteka prek
-- set_offer_status, ki preveri potrditev podjetja in obvezne podatke.

CREATE FUNCTION public.create_offer(
    p_business_location_id UUID,
    p_category_id UUID,
    p_type public.offer_type,
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_image_path TEXT DEFAULT NULL,
    p_original_price NUMERIC DEFAULT NULL,
    p_discounted_price NUMERIC DEFAULT NULL,
    p_discount_percentage NUMERIC DEFAULT NULL,
    p_terms TEXT DEFAULT NULL,
    p_valid_from TIMESTAMPTZ DEFAULT NULL,
    p_valid_until TIMESTAMPTZ DEFAULT NULL,
    p_total_quantity INTEGER DEFAULT NULL,
    p_max_quantity_per_user INTEGER DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_business_id UUID := public.location_business_id(p_business_location_id);
    v_offer_id UUID;
BEGIN
    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('LOCATION_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(v_business_id, 'can_manage_offers');

    IF NOT EXISTS (
        SELECT 1 FROM public.categories
        WHERE id = p_category_id AND is_active
    ) THEN
        PERFORM public.raise_api_error('CATEGORY_NOT_FOUND');
    END IF;

    IF p_type = 'PROMOTION' AND (p_total_quantity IS NOT NULL OR p_max_quantity_per_user IS NOT NULL) THEN
        PERFORM public.raise_api_error('VALIDATION_ERROR', 'Promotion offers have no inventory.');
    END IF;

    BEGIN
        INSERT INTO public.offers (
            business_location_id,
            category_id,
            created_by,
            type,
            title,
            description,
            image_path,
            original_price,
            discounted_price,
            discount_percentage,
            terms,
            valid_from,
            valid_until
        )
        VALUES (
            p_business_location_id,
            p_category_id,
            (SELECT auth.uid()),
            p_type,
            TRIM(p_title),
            NULLIF(TRIM(p_description), ''),
            NULLIF(TRIM(p_image_path), ''),
            p_original_price,
            p_discounted_price,
            -- Odstotek izracunamo sami, kadar sta podani obe ceni.
            CASE
                WHEN p_original_price IS NOT NULL AND p_discounted_price IS NOT NULL
                THEN ROUND((p_original_price - p_discounted_price) / NULLIF(p_original_price, 0) * 100, 2)
                ELSE p_discount_percentage
            END,
            NULLIF(TRIM(p_terms), ''),
            p_valid_from,
            p_valid_until
        )
        RETURNING id INTO v_offer_id;

        IF p_type = 'RESERVABLE' THEN
            INSERT INTO public.offer_inventory (
                offer_id,
                total_quantity,
                max_quantity_per_user
            )
            VALUES (
                v_offer_id,
                COALESCE(p_total_quantity, 0),
                p_max_quantity_per_user
            );
        END IF;
    EXCEPTION
        WHEN check_violation OR not_null_violation THEN
            PERFORM public.raise_api_error('VALIDATION_ERROR', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        v_business_id, p_business_location_id,
        'OFFER_CREATED', 'offer', v_offer_id,
        NULL, jsonb_build_object('title', TRIM(p_title), 'type', p_type)
    );

    RETURN v_offer_id;
END;
$$;

-- Celotna zamenjava urejljivih podatkov ponudbe (obrazec poslje vsa polja).
-- Vrste ponudbe in poslovalnice po ustvarjanju ni mogoce spremeniti.
CREATE FUNCTION public.update_offer(
    p_offer_id UUID,
    p_category_id UUID,
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_image_path TEXT DEFAULT NULL,
    p_original_price NUMERIC DEFAULT NULL,
    p_discounted_price NUMERIC DEFAULT NULL,
    p_discount_percentage NUMERIC DEFAULT NULL,
    p_terms TEXT DEFAULT NULL,
    p_valid_from TIMESTAMPTZ DEFAULT NULL,
    p_valid_until TIMESTAMPTZ DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_offer public.offers;
    v_business_id UUID := public.offer_business_id(p_offer_id);
BEGIN
    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('OFFER_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(v_business_id, 'can_manage_offers');

    SELECT * INTO v_offer
    FROM public.offers
    WHERE id = p_offer_id
    FOR UPDATE;

    IF v_offer.status = 'ARCHIVED' THEN
        PERFORM public.raise_api_error('OFFER_ARCHIVED');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.categories
        WHERE id = p_category_id AND is_active
    ) THEN
        PERFORM public.raise_api_error('CATEGORY_NOT_FOUND');
    END IF;

    BEGIN
        UPDATE public.offers
        SET
            category_id = p_category_id,
            title = TRIM(p_title),
            description = NULLIF(TRIM(p_description), ''),
            image_path = NULLIF(TRIM(p_image_path), ''),
            original_price = p_original_price,
            discounted_price = p_discounted_price,
            discount_percentage = CASE
                WHEN p_original_price IS NOT NULL AND p_discounted_price IS NOT NULL
                THEN ROUND((p_original_price - p_discounted_price) / NULLIF(p_original_price, 0) * 100, 2)
                ELSE p_discount_percentage
            END,
            terms = NULLIF(TRIM(p_terms), ''),
            valid_from = p_valid_from,
            valid_until = p_valid_until
        WHERE id = p_offer_id;
    EXCEPTION
        WHEN check_violation OR not_null_violation THEN
            PERFORM public.raise_api_error('VALIDATION_ERROR', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        v_business_id, v_offer.business_location_id,
        'OFFER_UPDATED', 'offer', p_offer_id,
        jsonb_build_object(
            'title', v_offer.title,
            'original_price', v_offer.original_price,
            'discounted_price', v_offer.discounted_price,
            'discount_percentage', v_offer.discount_percentage
        ),
        jsonb_build_object(
            'title', TRIM(p_title),
            'original_price', p_original_price,
            'discounted_price', p_discounted_price
        )
    );
END;
$$;

-- Dovoljeni prehodi: DRAFT -> ACTIVE, ACTIVE <-> PAUSED, vse -> ARCHIVED.
CREATE FUNCTION public.set_offer_status(
    p_offer_id UUID,
    p_status public.offer_status
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_offer public.offers;
    v_business_id UUID := public.offer_business_id(p_offer_id);
BEGIN
    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('OFFER_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(v_business_id, 'can_manage_offers');

    SELECT * INTO v_offer
    FROM public.offers
    WHERE id = p_offer_id
    FOR UPDATE;

    IF v_offer.status = p_status THEN
        RETURN;
    END IF;

    IF v_offer.status = 'ARCHIVED' THEN
        PERFORM public.raise_api_error('OFFER_ARCHIVED');
    END IF;

    IF p_status = 'DRAFT'
       OR (p_status = 'PAUSED' AND v_offer.status <> 'ACTIVE')
    THEN
        PERFORM public.raise_api_error(
            'INVALID_STATUS_TRANSITION',
            v_offer.status || ' -> ' || p_status
        );
    END IF;

    IF p_status = 'ACTIVE' THEN
        IF NOT public.is_business_public(v_business_id) THEN
            PERFORM public.raise_api_error('BUSINESS_NOT_VERIFIED');
        END IF;

        IF v_offer.valid_until IS NOT NULL AND v_offer.valid_until <= NOW() THEN
            PERFORM public.raise_api_error('OFFER_EXPIRED');
        END IF;

        IF v_offer.type = 'RESERVABLE' AND NOT EXISTS (
            SELECT 1
            FROM public.pickup_slots
            WHERE offer_id = p_offer_id
              AND is_active
              AND ends_at > NOW()
        ) THEN
            PERFORM public.raise_api_error('NO_PICKUP_SLOTS');
        END IF;
    END IF;

    BEGIN
        UPDATE public.offers
        SET
            status = p_status,
            published_at = CASE
                WHEN p_status = 'ACTIVE' THEN COALESCE(published_at, NOW())
                ELSE published_at
            END
        WHERE id = p_offer_id;
    EXCEPTION
        WHEN check_violation THEN
            -- Manjkajo obvezni podatki za objavo (opis, slika, obdobje, cene).
            PERFORM public.raise_api_error('OFFER_INCOMPLETE', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        v_business_id, v_offer.business_location_id,
        'OFFER_STATUS_CHANGED', 'offer', p_offer_id,
        jsonb_build_object('status', v_offer.status),
        jsonb_build_object('status', p_status)
    );
END;
$$;

CREATE FUNCTION public.set_offer_inventory(
    p_offer_id UUID,
    p_total_quantity INTEGER,
    p_max_quantity_per_user INTEGER DEFAULT NULL,
    p_low_stock_threshold INTEGER DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_business_id UUID := public.offer_business_id(p_offer_id);
    v_inventory public.offer_inventory;
BEGIN
    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('OFFER_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(v_business_id, 'can_manage_offers');

    SELECT * INTO v_inventory
    FROM public.offer_inventory
    WHERE offer_id = p_offer_id
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('OFFER_NOT_RESERVABLE');
    END IF;

    -- Zmanjsanje zaloge ne sme ogroziti ze potrjenih rezervacij.
    IF p_total_quantity < v_inventory.reserved_quantity + v_inventory.collected_quantity THEN
        PERFORM public.raise_api_error(
            'QUANTITY_BELOW_RESERVED',
            (v_inventory.reserved_quantity + v_inventory.collected_quantity)::TEXT
        );
    END IF;

    BEGIN
        UPDATE public.offer_inventory
        SET
            total_quantity = p_total_quantity,
            max_quantity_per_user = p_max_quantity_per_user,
            low_stock_threshold = p_low_stock_threshold
        WHERE offer_id = p_offer_id;
    EXCEPTION
        WHEN check_violation OR not_null_violation THEN
            PERFORM public.raise_api_error('VALIDATION_ERROR', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        v_business_id, NULL,
        'INVENTORY_UPDATED', 'offer', p_offer_id,
        jsonb_build_object('total_quantity', v_inventory.total_quantity),
        jsonb_build_object('total_quantity', p_total_quantity)
    );
END;
$$;

CREATE FUNCTION public.add_pickup_slot(
    p_offer_id UUID,
    p_starts_at TIMESTAMPTZ,
    p_ends_at TIMESTAMPTZ,
    p_max_reservations INTEGER DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_business_id UUID := public.offer_business_id(p_offer_id);
    v_slot_id UUID;
BEGIN
    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('OFFER_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(v_business_id, 'can_manage_offers');

    IF NOT EXISTS (
        SELECT 1 FROM public.offers
        WHERE id = p_offer_id AND type = 'RESERVABLE'
    ) THEN
        PERFORM public.raise_api_error('OFFER_NOT_RESERVABLE');
    END IF;

    IF p_starts_at IS NULL OR p_ends_at IS NULL
       OR p_ends_at <= p_starts_at
       OR p_ends_at <= NOW()
    THEN
        PERFORM public.raise_api_error('INVALID_PICKUP_SLOT');
    END IF;

    BEGIN
        INSERT INTO public.pickup_slots (
            offer_id,
            starts_at,
            ends_at,
            max_reservations
        )
        VALUES (
            p_offer_id,
            p_starts_at,
            p_ends_at,
            p_max_reservations
        )
        RETURNING id INTO v_slot_id;
    EXCEPTION
        WHEN unique_violation THEN
            PERFORM public.raise_api_error('PICKUP_SLOT_EXISTS');
        WHEN check_violation THEN
            PERFORM public.raise_api_error('INVALID_PICKUP_SLOT', SQLERRM);
    END;

    PERFORM public.write_audit_log(
        v_business_id, NULL,
        'PICKUP_SLOT_ADDED', 'pickup_slot', v_slot_id,
        NULL, jsonb_build_object('starts_at', p_starts_at, 'ends_at', p_ends_at)
    );

    RETURN v_slot_id;
END;
$$;

-- Obstojece rezervacije v terminu ostanejo veljavne; ponudnik jih
-- po potrebi preklice s provider_cancel_reservation.
CREATE FUNCTION public.deactivate_pickup_slot(p_slot_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_offer_id UUID;
    v_business_id UUID;
BEGIN
    SELECT offer_id INTO v_offer_id
    FROM public.pickup_slots
    WHERE id = p_slot_id;

    v_business_id := public.offer_business_id(v_offer_id);

    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('PICKUP_SLOT_NOT_FOUND');
    END IF;

    PERFORM public.require_business_permission(v_business_id, 'can_manage_offers');

    UPDATE public.pickup_slots
    SET is_active = FALSE
    WHERE id = p_slot_id;

    PERFORM public.write_audit_log(
        v_business_id, NULL,
        'PICKUP_SLOT_DEACTIVATED', 'pickup_slot', p_slot_id
    );
END;
$$;


-- 2. Interne funkcije za rezervacije

-- Sprosti zalogo in razveljavi prevzemno kodo za potekle rezervacije.
-- Klice se samodejno ob branju in ustvarjanju rezervacij, kasneje pa
-- ga lahko periodicno izvaja tudi Supabase Cron.
CREATE FUNCTION public.expire_overdue_reservations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_count INTEGER;
BEGIN
    WITH expired AS (
        UPDATE public.reservations
        SET status = 'EXPIRED'
        WHERE status = 'CONFIRMED'
          AND expires_at <= NOW()
        RETURNING id, offer_id, quantity, user_id, offer_title_snapshot
    ),
    released AS (
        UPDATE public.offer_inventory AS i
        SET reserved_quantity = i.reserved_quantity - s.quantity
        FROM (
            SELECT offer_id, SUM(quantity)::INTEGER AS quantity
            FROM expired
            GROUP BY offer_id
        ) AS s
        WHERE i.offer_id = s.offer_id
        RETURNING i.offer_id
    ),
    revoked AS (
        UPDATE public.reservation_tokens AS t
        SET revoked_at = NOW()
        FROM expired AS e
        WHERE t.reservation_id = e.id
          AND t.used_at IS NULL
          AND t.revoked_at IS NULL
        RETURNING t.reservation_id
    ),
    notified AS (
        INSERT INTO public.notifications (
            user_id,
            type,
            title,
            body,
            offer_id,
            reservation_id,
            deduplication_key
        )
        SELECT
            e.user_id,
            'RESERVATION_EXPIRED',
            'Rezervacija je potekla',
            'Rezervacija za ' || e.offer_title_snapshot || ' ni bila pravočasno prevzeta.',
            e.offer_id,
            e.id,
            'reservation-expired:' || e.id
        FROM expired AS e
        WHERE e.user_id IS NOT NULL
        ON CONFLICT (user_id, deduplication_key) DO NOTHING
        RETURNING id
    )
    SELECT COUNT(*) INTO v_count FROM expired;

    RETURN v_count;
END;
$$;

-- Ustvari nov prevzemni zeton in razveljavi prejsnjega.
-- V bazi hranimo samo SHA-256 povzetek zetona.
CREATE FUNCTION public.issue_reservation_token(p_reservation_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_token TEXT := 'BDQR-' || encode(extensions.gen_random_bytes(24), 'hex');
    v_expires_at TIMESTAMPTZ;
BEGIN
    SELECT expires_at INTO v_expires_at
    FROM public.reservations
    WHERE id = p_reservation_id;

    INSERT INTO public.reservation_tokens (
        reservation_id,
        token_hash,
        expires_at
    )
    VALUES (
        p_reservation_id,
        public.hash_token(v_token),
        v_expires_at
    )
    ON CONFLICT (reservation_id) DO UPDATE
    SET
        token_hash = EXCLUDED.token_hash,
        revoked_at = NULL;

    RETURN v_token;
END;
$$;

CREATE FUNCTION public.generate_reservation_code()
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SET search_path = ''
AS $$
DECLARE
    -- Brez znakov, ki jih je lahko zamenjati (0/O, 1/I/L).
    v_alphabet CONSTANT TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    v_bytes BYTEA;
    v_code TEXT;
BEGIN
    LOOP
        v_bytes := extensions.gen_random_bytes(6);
        v_code := 'BD-';

        FOR i IN 0..5 LOOP
            v_code := v_code || substr(
                v_alphabet,
                (get_byte(v_bytes, i) % length(v_alphabet)) + 1,
                1
            );
        END LOOP;

        EXIT WHEN NOT EXISTS (
            SELECT 1 FROM public.reservations
            WHERE reservation_code = v_code
        );
    END LOOP;

    RETURN v_code;
END;
$$;

CREATE FUNCTION public.release_reservation(
    p_reservation_id UUID,
    p_quantity INTEGER,
    p_offer_id UUID
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    UPDATE public.offer_inventory
    SET reserved_quantity = reserved_quantity - p_quantity
    WHERE offer_id = p_offer_id;

    UPDATE public.reservation_tokens
    SET revoked_at = NOW()
    WHERE reservation_id = p_reservation_id
      AND used_at IS NULL
      AND revoked_at IS NULL;
$$;

REVOKE EXECUTE ON FUNCTION
    public.expire_overdue_reservations(),
    public.issue_reservation_token(UUID),
    public.generate_reservation_code(),
    public.release_reservation(UUID, INTEGER, UUID)
FROM PUBLIC, anon, authenticated;


-- 3. Ustvarjanje rezervacije
-- Vrstica zaloge se zaklene (FOR UPDATE), zato lahko zadnji kos
-- ob socasnih zahtevah rezervira samo en kupec.
-- p_idempotency_key: UUID, ki ga aplikacija ustvari enkrat na poskus
-- rezervacije. Ponovljena zahteva z istim kljucem vrne isto rezervacijo.

CREATE FUNCTION public.create_reservation(
    p_offer_id UUID,
    p_pickup_slot_id UUID,
    p_quantity INTEGER,
    p_idempotency_key UUID
)
RETURNS TABLE (
    reservation_id UUID,
    reservation_code TEXT,
    qr_token TEXT,
    status public.reservation_status,
    quantity INTEGER,
    unit_price NUMERIC,
    total_price NUMERIC,
    pickup_starts_at TIMESTAMPTZ,
    pickup_ends_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    v_user_id UUID := public.require_user();
    v_existing public.reservations;
    v_offer public.offers;
    v_inventory public.offer_inventory;
    v_slot public.pickup_slots;
    v_business_id UUID;
    v_user_total INTEGER;
    v_reservation public.reservations;
BEGIN
    IF p_idempotency_key IS NULL THEN
        PERFORM public.raise_api_error('VALIDATION_ERROR', 'p_idempotency_key is required.');
    END IF;

    PERFORM public.expire_overdue_reservations();

    -- Zaklep zaloge serializira socasne rezervacije iste ponudbe.
    SELECT * INTO v_inventory
    FROM public.offer_inventory
    WHERE offer_id = p_offer_id
    FOR UPDATE;

    SELECT * INTO v_existing
    FROM public.reservations AS r
    WHERE r.user_id = v_user_id
      AND r.idempotency_key = p_idempotency_key;

    IF FOUND THEN
        RETURN QUERY
        SELECT
            v_existing.id,
            v_existing.reservation_code,
            CASE
                WHEN v_existing.status = 'CONFIRMED'
                THEN public.issue_reservation_token(v_existing.id)
            END,
            v_existing.status,
            v_existing.quantity,
            v_existing.unit_price,
            v_existing.total_price,
            s.starts_at,
            s.ends_at,
            v_existing.expires_at
        FROM public.pickup_slots AS s
        WHERE s.id = v_existing.pickup_slot_id;
        RETURN;
    END IF;

    IF p_quantity IS NULL OR p_quantity < 1 THEN
        PERFORM public.raise_api_error('INVALID_QUANTITY');
    END IF;

    SELECT * INTO v_offer
    FROM public.offers
    WHERE id = p_offer_id;

    IF NOT FOUND OR NOT public.is_offer_public(p_offer_id) THEN
        PERFORM public.raise_api_error('OFFER_NOT_AVAILABLE');
    END IF;

    IF v_offer.type <> 'RESERVABLE' OR v_inventory.offer_id IS NULL THEN
        PERFORM public.raise_api_error('OFFER_NOT_RESERVABLE');
    END IF;

    SELECT * INTO v_slot
    FROM public.pickup_slots
    WHERE id = p_pickup_slot_id
      AND offer_id = p_offer_id;

    IF NOT FOUND OR NOT v_slot.is_active OR v_slot.ends_at <= NOW() THEN
        PERFORM public.raise_api_error('PICKUP_SLOT_NOT_AVAILABLE');
    END IF;

    IF v_slot.max_reservations IS NOT NULL AND (
        SELECT COUNT(*)
        FROM public.reservations AS r
        WHERE r.pickup_slot_id = v_slot.id
          AND r.status IN ('CONFIRMED', 'COMPLETED')
    ) >= v_slot.max_reservations THEN
        PERFORM public.raise_api_error('PICKUP_SLOT_FULL');
    END IF;

    IF v_inventory.max_quantity_per_user IS NOT NULL THEN
        SELECT COALESCE(SUM(r.quantity), 0) INTO v_user_total
        FROM public.reservations AS r
        WHERE r.user_id = v_user_id
          AND r.offer_id = p_offer_id
          AND r.status IN ('CONFIRMED', 'COMPLETED');

        IF v_user_total + p_quantity > v_inventory.max_quantity_per_user THEN
            PERFORM public.raise_api_error(
                'QUANTITY_LIMIT_EXCEEDED',
                GREATEST(v_inventory.max_quantity_per_user - v_user_total, 0)::TEXT
            );
        END IF;
    END IF;

    IF v_inventory.available_quantity < p_quantity THEN
        PERFORM public.raise_api_error(
            'INSUFFICIENT_STOCK',
            v_inventory.available_quantity::TEXT
        );
    END IF;

    -- Dogovorjeno ceno shranimo ob rezervaciji, da poznejse spremembe
    -- ponudbe ne vplivajo na ze potrjene rezervacije.
    INSERT INTO public.reservations (
        reservation_code,
        user_id,
        offer_id,
        pickup_slot_id,
        quantity,
        unit_price,
        original_unit_price,
        offer_title_snapshot,
        idempotency_key,
        expires_at
    )
    VALUES (
        public.generate_reservation_code(),
        v_user_id,
        p_offer_id,
        p_pickup_slot_id,
        p_quantity,
        v_offer.discounted_price,
        v_offer.original_price,
        v_offer.title,
        p_idempotency_key,
        v_slot.ends_at
    )
    RETURNING * INTO v_reservation;

    UPDATE public.offer_inventory
    SET reserved_quantity = reserved_quantity + p_quantity
    WHERE offer_id = p_offer_id;

    v_business_id := public.offer_business_id(p_offer_id);

    PERFORM public.create_notification(
        v_user_id,
        'RESERVATION_CONFIRMED',
        'Rezervacija potrjena',
        'Rezervacija ' || v_reservation.reservation_code || ' za ' || v_offer.title || ' je potrjena.',
        p_offer_id, v_reservation.id, v_business_id,
        'reservation-confirmed:' || v_reservation.id
    );

    PERFORM public.notify_business_members(
        v_business_id, 'can_manage_reservations',
        'NEW_RESERVATION',
        'Nova rezervacija',
        p_quantity || '× ' || v_offer.title || ' (' || v_reservation.reservation_code || ')',
        p_offer_id, v_reservation.id
    );

    RETURN QUERY
    SELECT
        v_reservation.id,
        v_reservation.reservation_code,
        public.issue_reservation_token(v_reservation.id),
        v_reservation.status,
        v_reservation.quantity,
        v_reservation.unit_price,
        v_reservation.total_price,
        v_slot.starts_at,
        v_slot.ends_at,
        v_reservation.expires_at;
END;
$$;


-- 4. QR-koda za prikaz kupcu
-- Vsak klic ustvari nov zeton in razveljavi prejsnjega
-- (npr. stare posnetke zaslona).

CREATE FUNCTION public.get_reservation_qr(p_reservation_id UUID)
RETURNS TABLE (
    reservation_code TEXT,
    qr_token TEXT,
    expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    v_user_id UUID := public.require_user();
    v_reservation public.reservations;
BEGIN
    PERFORM public.expire_overdue_reservations();

    SELECT * INTO v_reservation
    FROM public.reservations AS r
    WHERE r.id = p_reservation_id
      AND r.user_id = v_user_id;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_FOUND');
    END IF;

    IF v_reservation.status <> 'CONFIRMED' THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_ACTIVE', v_reservation.status::TEXT);
    END IF;

    RETURN QUERY
    SELECT
        v_reservation.reservation_code,
        public.issue_reservation_token(v_reservation.id),
        v_reservation.expires_at;
END;
$$;


-- 5. Preklic rezervacije

-- Kupec lahko preklice rezervacijo do zacetka termina prevzema.
CREATE FUNCTION public.cancel_reservation(p_reservation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := public.require_user();
    v_reservation public.reservations;
    v_slot_starts_at TIMESTAMPTZ;
BEGIN
    SELECT * INTO v_reservation
    FROM public.reservations
    WHERE id = p_reservation_id
      AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_FOUND');
    END IF;

    IF v_reservation.status <> 'CONFIRMED' THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_ACTIVE', v_reservation.status::TEXT);
    END IF;

    SELECT starts_at INTO v_slot_starts_at
    FROM public.pickup_slots
    WHERE id = v_reservation.pickup_slot_id;

    IF v_slot_starts_at <= NOW() THEN
        PERFORM public.raise_api_error('CANCELLATION_WINDOW_CLOSED');
    END IF;

    UPDATE public.reservations
    SET
        status = 'CANCELLED',
        cancelled_at = NOW(),
        cancelled_by = v_user_id
    WHERE id = p_reservation_id;

    PERFORM public.release_reservation(
        p_reservation_id, v_reservation.quantity, v_reservation.offer_id
    );

    PERFORM public.notify_business_members(
        public.offer_business_id(v_reservation.offer_id), 'can_manage_reservations',
        'RESERVATION_CANCELLED',
        'Rezervacija preklicana',
        'Kupec je preklical rezervacijo ' || v_reservation.reservation_code || '.',
        v_reservation.offer_id, p_reservation_id
    );
END;
$$;

-- Ponudnik lahko v izjemnih primerih preklice rezervacijo z razlogom.
CREATE FUNCTION public.provider_cancel_reservation(
    p_reservation_id UUID,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_reservation public.reservations;
    v_business_id UUID;
BEGIN
    PERFORM public.require_user();

    SELECT * INTO v_reservation
    FROM public.reservations
    WHERE id = p_reservation_id
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_FOUND');
    END IF;

    v_business_id := public.offer_business_id(v_reservation.offer_id);

    PERFORM public.require_business_permission(v_business_id, 'can_manage_reservations');

    IF v_reservation.status <> 'CONFIRMED' THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_ACTIVE', v_reservation.status::TEXT);
    END IF;

    IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
        PERFORM public.raise_api_error('REASON_REQUIRED');
    END IF;

    UPDATE public.reservations
    SET
        status = 'CANCELLED_BY_PROVIDER',
        cancelled_at = NOW(),
        cancelled_by = (SELECT auth.uid()),
        cancellation_reason = TRIM(p_reason)
    WHERE id = p_reservation_id;

    PERFORM public.release_reservation(
        p_reservation_id, v_reservation.quantity, v_reservation.offer_id
    );

    IF v_reservation.user_id IS NOT NULL THEN
        PERFORM public.create_notification(
            v_reservation.user_id,
            'RESERVATION_CANCELLED_BY_PROVIDER',
            'Ponudnik je preklical rezervacijo',
            'Rezervacija ' || v_reservation.reservation_code || ' je preklicana. Razlog: ' || TRIM(p_reason),
            v_reservation.offer_id, p_reservation_id, v_business_id,
            'reservation-cancelled-by-provider:' || p_reservation_id
        );
    END IF;

    PERFORM public.write_audit_log(
        v_business_id, NULL,
        'RESERVATION_CANCELLED_BY_PROVIDER', 'reservation', p_reservation_id,
        NULL, jsonb_build_object('reason', TRIM(p_reason))
    );
END;
$$;


-- 6. Pregled rezervacij

CREATE FUNCTION public.get_my_reservations(
    p_status public.reservation_status DEFAULT NULL
)
RETURNS TABLE (
    reservation_id UUID,
    reservation_code TEXT,
    status public.reservation_status,
    quantity INTEGER,
    unit_price NUMERIC,
    original_unit_price NUMERIC,
    total_price NUMERIC,
    savings NUMERIC,
    currency TEXT,
    offer_id UUID,
    offer_title TEXT,
    offer_image_path TEXT,
    business_id UUID,
    business_name TEXT,
    location_id UUID,
    location_name TEXT,
    street_address TEXT,
    city TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    pickup_starts_at TIMESTAMPTZ,
    pickup_ends_at TIMESTAMPTZ,
    can_cancel BOOLEAN,
    created_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    completed_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    v_user_id UUID := public.require_user();
BEGIN
    PERFORM public.expire_overdue_reservations();

    RETURN QUERY
    SELECT
        r.id,
        r.reservation_code,
        r.status,
        r.quantity,
        r.unit_price,
        r.original_unit_price,
        r.total_price,
        (r.original_unit_price - r.unit_price) * r.quantity,
        r.currency,
        o.id,
        r.offer_title_snapshot,
        o.image_path,
        b.id,
        b.name,
        l.id,
        l.name,
        l.street_address,
        l.city,
        extensions.st_y(l.location::extensions.geometry),
        extensions.st_x(l.location::extensions.geometry),
        s.starts_at,
        s.ends_at,
        r.status = 'CONFIRMED' AND s.starts_at > NOW(),
        r.created_at,
        r.expires_at,
        r.cancelled_at,
        r.cancellation_reason,
        r.completed_at
    FROM public.reservations AS r
    JOIN public.offers AS o
        ON o.id = r.offer_id
    JOIN public.business_locations AS l
        ON l.id = o.business_location_id
    JOIN public.businesses AS b
        ON b.id = l.business_id
    JOIN public.pickup_slots AS s
        ON s.id = r.pickup_slot_id
    WHERE r.user_id = v_user_id
      AND (p_status IS NULL OR r.status = p_status)
    ORDER BY
        (r.status = 'CONFIRMED') DESC,
        s.starts_at DESC;
END;
$$;

CREATE FUNCTION public.get_business_reservations(
    p_business_id UUID,
    p_status public.reservation_status DEFAULT NULL,
    p_from TIMESTAMPTZ DEFAULT NULL,
    p_to TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
    reservation_id UUID,
    reservation_code TEXT,
    status public.reservation_status,
    quantity INTEGER,
    unit_price NUMERIC,
    total_price NUMERIC,
    offer_id UUID,
    offer_title TEXT,
    location_id UUID,
    customer_first_name TEXT,
    customer_last_name TEXT,
    pickup_starts_at TIMESTAMPTZ,
    pickup_ends_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    completed_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
BEGIN
    PERFORM public.require_user();

    IF NOT (
        public.has_business_permission(p_business_id, 'can_manage_reservations')
        OR public.has_business_permission(p_business_id, 'can_confirm_pickups')
    ) THEN
        PERFORM public.raise_api_error('FORBIDDEN', 'can_manage_reservations');
    END IF;

    PERFORM public.expire_overdue_reservations();

    RETURN QUERY
    SELECT
        r.id,
        r.reservation_code,
        r.status,
        r.quantity,
        r.unit_price,
        r.total_price,
        r.offer_id,
        r.offer_title_snapshot,
        l.id,
        p.first_name,
        p.last_name,
        s.starts_at,
        s.ends_at,
        r.created_at,
        r.cancelled_at,
        r.cancellation_reason,
        r.completed_at
    FROM public.reservations AS r
    JOIN public.offers AS o
        ON o.id = r.offer_id
    JOIN public.business_locations AS l
        ON l.id = o.business_location_id
    JOIN public.pickup_slots AS s
        ON s.id = r.pickup_slot_id
    LEFT JOIN public.profiles AS p
        ON p.id = r.user_id
    WHERE l.business_id = p_business_id
      AND (p_status IS NULL OR r.status = p_status)
      AND (p_from IS NULL OR s.ends_at >= p_from)
      AND (p_to IS NULL OR s.starts_at < p_to)
    ORDER BY s.starts_at, r.created_at;
END;
$$;


-- 7. Prevzem
-- Korak 1: verify_pickup (skeniranje QR-kode ali rocni vnos kode BD-XXXXXX)
-- Korak 2: confirm_pickup po izrocitvi izdelkov in placilu

CREATE FUNCTION public.verify_pickup(p_code TEXT)
RETURNS TABLE (
    reservation_id UUID,
    reservation_code TEXT,
    status public.reservation_status,
    can_confirm BOOLEAN,
    quantity INTEGER,
    unit_price NUMERIC,
    original_unit_price NUMERIC,
    total_price NUMERIC,
    offer_id UUID,
    offer_title TEXT,
    business_id UUID,
    location_id UUID,
    customer_first_name TEXT,
    customer_last_name TEXT,
    pickup_starts_at TIMESTAMPTZ,
    pickup_ends_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    v_code TEXT := TRIM(p_code);
    v_reservation_id UUID;
    v_token public.reservation_tokens;
    v_business_id UUID;
BEGIN
    PERFORM public.require_user();
    PERFORM public.expire_overdue_reservations();

    IF v_code IS NULL OR v_code = '' THEN
        PERFORM public.raise_api_error('INVALID_CODE');
    END IF;

    IF v_code LIKE 'BDQR-%' THEN
        SELECT * INTO v_token
        FROM public.reservation_tokens
        WHERE token_hash = public.hash_token(v_code);

        IF NOT FOUND THEN
            PERFORM public.raise_api_error('INVALID_CODE');
        END IF;

        -- Zamenjan zeton aktivne rezervacije (npr. star posnetek zaslona)
        -- ni veljaven. Pri koncanih rezervacijah vrnemo njihov status.
        IF v_token.revoked_at IS NOT NULL AND v_token.used_at IS NULL AND EXISTS (
            SELECT 1 FROM public.reservations AS r
            WHERE r.id = v_token.reservation_id AND r.status = 'CONFIRMED'
        ) THEN
            PERFORM public.raise_api_error('QR_CODE_EXPIRED');
        END IF;

        v_reservation_id := v_token.reservation_id;
    ELSE
        SELECT r.id INTO v_reservation_id
        FROM public.reservations AS r
        WHERE r.reservation_code = UPPER(v_code);

        IF v_reservation_id IS NULL THEN
            PERFORM public.raise_api_error('INVALID_CODE');
        END IF;
    END IF;

    SELECT public.offer_business_id(r.offer_id) INTO v_business_id
    FROM public.reservations AS r
    WHERE r.id = v_reservation_id;

    IF NOT public.has_business_permission(v_business_id, 'can_confirm_pickups') THEN
        -- Tuje rezervacije ne razkrivamo.
        PERFORM public.raise_api_error('INVALID_CODE');
    END IF;

    RETURN QUERY
    SELECT
        r.id,
        r.reservation_code,
        r.status,
        r.status = 'CONFIRMED' AND r.expires_at > NOW(),
        r.quantity,
        r.unit_price,
        r.original_unit_price,
        r.total_price,
        r.offer_id,
        r.offer_title_snapshot,
        v_business_id,
        o.business_location_id,
        p.first_name,
        p.last_name,
        s.starts_at,
        s.ends_at,
        r.completed_at
    FROM public.reservations AS r
    JOIN public.offers AS o
        ON o.id = r.offer_id
    JOIN public.pickup_slots AS s
        ON s.id = r.pickup_slot_id
    LEFT JOIN public.profiles AS p
        ON p.id = r.user_id
    WHERE r.id = v_reservation_id;
END;
$$;

-- Zaklep vrstice prepreci, da bi dva zaposlena hkrati potrdila
-- isto rezervacijo.
CREATE FUNCTION public.confirm_pickup(p_reservation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := public.require_user();
    v_reservation public.reservations;
    v_business_id UUID;
BEGIN
    SELECT * INTO v_reservation
    FROM public.reservations
    WHERE id = p_reservation_id
    FOR UPDATE;

    IF NOT FOUND THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_FOUND');
    END IF;

    v_business_id := public.offer_business_id(v_reservation.offer_id);

    IF NOT public.has_business_permission(v_business_id, 'can_confirm_pickups') THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_FOUND');
    END IF;

    IF v_reservation.status = 'CONFIRMED' AND v_reservation.expires_at <= NOW() THEN
        PERFORM public.expire_overdue_reservations();
        PERFORM public.raise_api_error('RESERVATION_EXPIRED');
    END IF;

    IF v_reservation.status <> 'CONFIRMED' THEN
        PERFORM public.raise_api_error('RESERVATION_NOT_ACTIVE', v_reservation.status::TEXT);
    END IF;

    UPDATE public.reservations
    SET
        status = 'COMPLETED',
        completed_at = NOW(),
        completed_by = v_user_id
    WHERE id = p_reservation_id;

    UPDATE public.offer_inventory
    SET
        reserved_quantity = reserved_quantity - v_reservation.quantity,
        collected_quantity = collected_quantity + v_reservation.quantity
    WHERE offer_id = v_reservation.offer_id;

    UPDATE public.reservation_tokens
    SET used_at = NOW(), revoked_at = NULL
    WHERE reservation_id = p_reservation_id;

    IF v_reservation.user_id IS NOT NULL THEN
        PERFORM public.create_notification(
            v_reservation.user_id,
            'RESERVATION_COMPLETED',
            'Prevzem potrjen',
            'Hvala za prevzem rezervacije ' || v_reservation.reservation_code || '.',
            v_reservation.offer_id, p_reservation_id, v_business_id,
            'reservation-completed:' || p_reservation_id
        );
    END IF;

    PERFORM public.write_audit_log(
        v_business_id, NULL,
        'PICKUP_CONFIRMED', 'reservation', p_reservation_id
    );
END;
$$;


-- 8. Poslovna statistika

CREATE FUNCTION public.get_business_statistics(
    p_business_id UUID,
    p_from TIMESTAMPTZ DEFAULT NULL,
    p_to TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
    active_offers INTEGER,
    total_reservations INTEGER,
    completed_reservations INTEGER,
    cancelled_reservations INTEGER,
    expired_reservations INTEGER,
    reserved_items INTEGER,
    collected_items INTEGER,
    completed_value NUMERIC,
    customer_savings NUMERIC,
    saved_offers INTEGER,
    followers INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
BEGIN
    PERFORM public.require_business_permission(p_business_id, 'can_view_statistics');
    PERFORM public.expire_overdue_reservations();

    RETURN QUERY
    WITH biz_offers AS (
        SELECT o.*
        FROM public.offers AS o
        JOIN public.business_locations AS l
            ON l.id = o.business_location_id
        WHERE l.business_id = p_business_id
    ),
    res AS (
        SELECT r.*
        FROM public.reservations AS r
        WHERE r.offer_id IN (SELECT id FROM biz_offers)
          AND (p_from IS NULL OR r.created_at >= p_from)
          AND (p_to IS NULL OR r.created_at < p_to)
    )
    SELECT
        (SELECT COUNT(*)::INTEGER FROM biz_offers
         WHERE status = 'ACTIVE' AND valid_from <= NOW() AND valid_until > NOW()),
        (SELECT COUNT(*)::INTEGER FROM res),
        (SELECT COUNT(*)::INTEGER FROM res WHERE status = 'COMPLETED'),
        (SELECT COUNT(*)::INTEGER FROM res WHERE status IN ('CANCELLED', 'CANCELLED_BY_PROVIDER')),
        (SELECT COUNT(*)::INTEGER FROM res WHERE status = 'EXPIRED'),
        (SELECT COALESCE(SUM(quantity), 0)::INTEGER FROM res WHERE status IN ('CONFIRMED', 'COMPLETED')),
        (SELECT COALESCE(SUM(quantity), 0)::INTEGER FROM res WHERE status = 'COMPLETED'),
        (SELECT COALESCE(SUM(total_price), 0) FROM res WHERE status = 'COMPLETED'),
        (SELECT COALESCE(SUM((original_unit_price - unit_price) * quantity), 0) FROM res WHERE status = 'COMPLETED'),
        (SELECT COUNT(*)::INTEGER FROM public.saved_offers
         WHERE offer_id IN (SELECT id FROM biz_offers)),
        (SELECT COUNT(*)::INTEGER FROM public.favorite_businesses
         WHERE business_id = p_business_id);
END;
$$;


-- 9. Administracija: odstranitev neustrezne ponudbe

CREATE FUNCTION public.admin_archive_offer(
    p_offer_id UUID,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_business_id UUID := public.offer_business_id(p_offer_id);
BEGIN
    PERFORM public.require_platform_admin();

    IF v_business_id IS NULL THEN
        PERFORM public.raise_api_error('OFFER_NOT_FOUND');
    END IF;

    IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
        PERFORM public.raise_api_error('REASON_REQUIRED');
    END IF;

    UPDATE public.offers
    SET status = 'ARCHIVED'
    WHERE id = p_offer_id;

    PERFORM public.write_audit_log(
        v_business_id, NULL,
        'OFFER_REMOVED_BY_ADMIN', 'offer', p_offer_id,
        NULL, jsonb_build_object('reason', TRIM(p_reason))
    );
END;
$$;


-- 10. Shranjene ponudbe in priljubljena podjetja

GRANT INSERT (user_id, offer_id)
ON TABLE public.saved_offers
TO authenticated;

CREATE POLICY saved_offers_insert_own
ON public.saved_offers
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT public.is_offer_public(offer_id))
);

GRANT INSERT (user_id, business_id)
ON TABLE public.favorite_businesses
TO authenticated;

CREATE POLICY favorite_businesses_insert_own
ON public.favorite_businesses
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT public.is_business_public(business_id))
);

-- Shranjene ponudbe vkljucno s poteklimi (is_available = FALSE).
CREATE FUNCTION public.get_saved_offers()
RETURNS TABLE (
    offer_id UUID,
    type public.offer_type,
    title TEXT,
    image_path TEXT,
    original_price NUMERIC,
    discounted_price NUMERIC,
    discount_percentage NUMERIC,
    valid_until TIMESTAMPTZ,
    business_id UUID,
    business_name TEXT,
    location_id UUID,
    city TEXT,
    is_available BOOLEAN,
    saved_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
    v_user_id UUID := public.require_user();
BEGIN
    RETURN QUERY
    SELECT
        o.id,
        o.type,
        o.title,
        o.image_path,
        o.original_price,
        o.discounted_price,
        o.discount_percentage,
        o.valid_until,
        b.id,
        b.name,
        l.id,
        l.city,
        public.is_offer_public(o.id),
        so.created_at
    FROM public.saved_offers AS so
    JOIN public.offers AS o
        ON o.id = so.offer_id
    JOIN public.business_locations AS l
        ON l.id = o.business_location_id
    JOIN public.businesses AS b
        ON b.id = l.business_id
    WHERE so.user_id = v_user_id
    ORDER BY public.is_offer_public(o.id) DESC, so.created_at DESC;
END;
$$;


-- 11. Storage: fotografije ponudb, logotipi in profilne slike
-- Poti: offer-images/{business_id}/..., business-logos/{business_id}/...,
-- profile-avatars/{user_id}/...
-- Bucketa za ponudbe in logotipe ostajata zasebna; aplikacija za prikaz
-- uporabi createSignedUrl(s), branje pa je dovoljeno vsem.

CREATE POLICY offer_images_select_all
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'offer-images');

CREATE POLICY offer_images_insert_member
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'offer-images'
    AND public.has_business_permission(
        public.try_cast_uuid((storage.foldername(name))[1]),
        'can_manage_offers'
    )
);

CREATE POLICY offer_images_update_member
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'offer-images'
    AND public.has_business_permission(
        public.try_cast_uuid((storage.foldername(name))[1]),
        'can_manage_offers'
    )
);

CREATE POLICY offer_images_delete_member
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'offer-images'
    AND public.has_business_permission(
        public.try_cast_uuid((storage.foldername(name))[1]),
        'can_manage_offers'
    )
);

CREATE POLICY business_logos_select_all
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'business-logos');

CREATE POLICY business_logos_insert_owner
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'business-logos'
    AND public.has_business_permission(
        public.try_cast_uuid((storage.foldername(name))[1]),
        'can_manage_team'
    )
);

CREATE POLICY business_logos_update_owner
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'business-logos'
    AND public.has_business_permission(
        public.try_cast_uuid((storage.foldername(name))[1]),
        'can_manage_team'
    )
);

CREATE POLICY business_logos_delete_owner
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'business-logos'
    AND public.has_business_permission(
        public.try_cast_uuid((storage.foldername(name))[1]),
        'can_manage_team'
    )
);

CREATE POLICY profile_avatars_select_own
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'profile-avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
);

CREATE POLICY profile_avatars_insert_own
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'profile-avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
);

CREATE POLICY profile_avatars_update_own
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'profile-avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
);

CREATE POLICY profile_avatars_delete_own
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'profile-avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
);


-- 12. Pravice izvajanja

REVOKE EXECUTE ON FUNCTION
    public.create_offer(UUID, UUID, public.offer_type, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER, INTEGER),
    public.update_offer(UUID, UUID, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, TIMESTAMPTZ),
    public.set_offer_status(UUID, public.offer_status),
    public.set_offer_inventory(UUID, INTEGER, INTEGER, INTEGER),
    public.add_pickup_slot(UUID, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER),
    public.deactivate_pickup_slot(UUID),
    public.create_reservation(UUID, UUID, INTEGER, UUID),
    public.get_reservation_qr(UUID),
    public.cancel_reservation(UUID),
    public.provider_cancel_reservation(UUID, TEXT),
    public.get_my_reservations(public.reservation_status),
    public.get_business_reservations(UUID, public.reservation_status, TIMESTAMPTZ, TIMESTAMPTZ),
    public.verify_pickup(TEXT),
    public.confirm_pickup(UUID),
    public.get_business_statistics(UUID, TIMESTAMPTZ, TIMESTAMPTZ),
    public.admin_archive_offer(UUID, TEXT),
    public.get_saved_offers()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
    public.create_offer(UUID, UUID, public.offer_type, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER, INTEGER),
    public.update_offer(UUID, UUID, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, TIMESTAMPTZ),
    public.set_offer_status(UUID, public.offer_status),
    public.set_offer_inventory(UUID, INTEGER, INTEGER, INTEGER),
    public.add_pickup_slot(UUID, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER),
    public.deactivate_pickup_slot(UUID),
    public.create_reservation(UUID, UUID, INTEGER, UUID),
    public.get_reservation_qr(UUID),
    public.cancel_reservation(UUID),
    public.provider_cancel_reservation(UUID, TEXT),
    public.get_my_reservations(public.reservation_status),
    public.get_business_reservations(UUID, public.reservation_status, TIMESTAMPTZ, TIMESTAMPTZ),
    public.verify_pickup(TEXT),
    public.confirm_pickup(UUID),
    public.get_business_statistics(UUID, TIMESTAMPTZ, TIMESTAMPTZ),
    public.admin_archive_offer(UUID, TEXT),
    public.get_saved_offers()
TO authenticated;
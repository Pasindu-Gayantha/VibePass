-- ============================================================================
-- VibePass Database Migration: Transactional RPCs for Orders, Demo Payment & Check-in
-- Prepared for Pasindu Gimhana (ICT24845) - Backend Developer
-- Follows strict database transaction, row-locking & security guidelines
-- ============================================================================

-- 0. Schema Preparation: Add idempotency_key to orders if not present
ALTER TABLE IF EXISTS public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_user_idempotency
  ON public.orders (user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- ============================================================================
-- 1. Atomic Order Reservation RPC
-- Locks ticket_tiers row, enforces promo rules with advisory lock,
-- decrements stock atomically, enforces idempotency, inserts pending order.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.reserve_vibepass_order(
  p_actor_user_id UUID,
  p_tier_id UUID,
  p_quantity INTEGER,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_payment_method TEXT,
  p_promo_code TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tier RECORD;
  v_promo RECORD;
  v_event RECORD;
  v_existing_order RECORD;
  v_unit_price NUMERIC;
  v_discount_percent NUMERIC := 0;
  v_original_amount NUMERIC;
  v_discount_amount NUMERIC := 0;
  v_final_amount NUMERIC;
  v_booking_ref TEXT;
  v_order_id UUID;
  v_existing_order_count INTEGER;
  v_clean_code TEXT := NULL;
  v_promo_id UUID := NULL;
  v_clean_idempotency TEXT := NULL;
BEGIN
  -- 1. Security check: Caller identity enforcement
  IF auth.role() = 'authenticated' THEN
    IF p_actor_user_id IS NOT NULL AND p_actor_user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Caller identity mismatch: cannot execute on behalf of another user' USING ERRCODE = '42501';
    END IF;
    p_actor_user_id := auth.uid();
  END IF;

  IF p_actor_user_id IS NULL THEN
    RAISE EXCEPTION 'Actor user ID is required' USING ERRCODE = '42501';
  END IF;

  -- 2. Validate quantity bounds
  IF p_quantity < 1 OR p_quantity > 10 THEN
    RAISE EXCEPTION 'Quantity must be between 1 and 10' USING ERRCODE = 'P0001';
  END IF;

  -- 3. Idempotency Check: Return existing order if key was already submitted by this user
  IF p_idempotency_key IS NOT NULL AND trim(p_idempotency_key) <> '' THEN
    v_clean_idempotency := trim(p_idempotency_key);

    SELECT id, booking_reference, quantity, total_amount, payment_status, payment_method, tier_id
    INTO v_existing_order
    FROM public.orders
    WHERE user_id = p_actor_user_id AND idempotency_key = v_clean_idempotency;

    IF FOUND THEN
      SELECT tier_name INTO v_tier FROM public.ticket_tiers WHERE id = v_existing_order.tier_id;
      RETURN jsonb_build_object(
        'id', v_existing_order.id,
        'booking_reference', v_existing_order.booking_reference,
        'tier_name', coalesce(v_tier.tier_name, 'General'),
        'quantity', v_existing_order.quantity,
        'total_amount', v_existing_order.total_amount,
        'payment_status', v_existing_order.payment_status,
        'payment_method', v_existing_order.payment_method,
        'idempotent_replay', true
      );
    END IF;
  END IF;

  -- 4. Lock and fetch ticket tier (pessimistic row lock to prevent overselling)
  SELECT id, event_id, tier_name, price, available_quantity
  INTO v_tier
  FROM public.ticket_tiers
  WHERE id = p_tier_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ticket tier not found' USING ERRCODE = 'P0001';
  END IF;

  -- 5. Verify stock
  IF v_tier.available_quantity < p_quantity THEN
    RAISE EXCEPTION 'Insufficient ticket stock available' USING ERRCODE = 'P0001';
  END IF;

  -- 6. Fetch event status
  SELECT id, event_date, status INTO v_event
  FROM public.events
  WHERE id = v_tier.event_id;

  IF NOT FOUND OR v_event.status <> 'published' THEN
    RAISE EXCEPTION 'Event is not published for booking' USING ERRCODE = 'P0001';
  END IF;

  -- 7. Calculate authoritative price
  v_unit_price := v_tier.price;
  v_original_amount := v_unit_price * p_quantity;

  -- 8. Handle promo validation if provided
  IF p_promo_code IS NOT NULL AND trim(p_promo_code) <> '' THEN
    v_clean_code := upper(trim(p_promo_code));

    -- Serialize concurrent promo claims for this user using transactional advisory lock
    PERFORM pg_advisory_xact_lock(hashtext(p_actor_user_id::text || '_promo_' || v_clean_code));

    SELECT id, code, discount_percent, is_active
    INTO v_promo
    FROM public.promo_codes
    WHERE code = v_clean_code;

    IF NOT FOUND OR NOT v_promo.is_active THEN
      RAISE EXCEPTION 'Promo code is invalid or inactive' USING ERRCODE = 'P0001';
    END IF;

    v_promo_id := v_promo.id;

    -- WELCOME20: First booking only (no prior demo_paid or active pending orders)
    IF v_clean_code = 'WELCOME20' THEN
      SELECT count(*) INTO v_existing_order_count
      FROM public.orders
      WHERE user_id = p_actor_user_id
        AND payment_status IN ('demo_paid', 'pending');

      IF v_existing_order_count > 0 THEN
        RAISE EXCEPTION 'WELCOME20 is valid for your first successful booking only' USING ERRCODE = 'P0001';
      END IF;
    END IF;

    -- WEEKEND10: Sri Lanka weekend only & single use per account
    IF v_clean_code = 'WEEKEND10' THEN
      -- Check Asia/Colombo day of week (0=Sun, 6=Sat)
      IF EXTRACT(DOW FROM (v_event.event_date AT TIME ZONE 'Asia/Colombo')) NOT IN (0, 6) THEN
        RAISE EXCEPTION 'WEEKEND10 is only valid for weekend events (Saturday or Sunday)' USING ERRCODE = 'P0001';
      END IF;

      SELECT count(*) INTO v_existing_order_count
      FROM public.orders
      WHERE user_id = p_actor_user_id
        AND promo_code_id = v_promo_id
        AND payment_status IN ('demo_paid', 'pending');

      IF v_existing_order_count > 0 THEN
        RAISE EXCEPTION 'WEEKEND10 has already been redeemed on this account' USING ERRCODE = 'P0001';
      END IF;
    END IF;

    v_discount_percent := v_promo.discount_percent;
    v_discount_amount := round((v_original_amount * v_discount_percent) / 100);
  END IF;

  v_final_amount := v_original_amount - v_discount_amount;

  -- 9. Atomic stock decrement
  UPDATE public.ticket_tiers
  SET available_quantity = available_quantity - p_quantity
  WHERE id = p_tier_id;

  -- 10. Generate booking reference
  v_booking_ref := 'VP-' || upper(to_hex(extract(epoch from now())::bigint)) || '-' || upper(substr(md5(random()::text), 1, 6));

  -- 11. Insert pending order
  INSERT INTO public.orders (
    user_id,
    tier_id,
    quantity,
    total_amount,
    promo_code_id,
    payment_method,
    payment_status,
    booking_reference,
    customer_name,
    customer_email,
    customer_phone,
    idempotency_key
  ) VALUES (
    p_actor_user_id,
    p_tier_id,
    p_quantity,
    v_final_amount,
    v_promo_id,
    p_payment_method,
    'pending',
    v_booking_ref,
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    v_clean_idempotency
  )
  RETURNING id INTO v_order_id;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'booking_reference', v_booking_ref,
    'tier_name', v_tier.tier_name,
    'quantity', p_quantity,
    'total_amount', v_final_amount,
    'payment_status', 'pending',
    'payment_method', p_payment_method,
    'idempotent_replay', false
  );
END;
$$;

-- Revoke from public, grant to service_role and authenticated
REVOKE EXECUTE ON FUNCTION public.reserve_vibepass_order FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_vibepass_order TO service_role;
GRANT EXECUTE ON FUNCTION public.reserve_vibepass_order TO authenticated;

-- ============================================================================
-- 2. Idempotent Demo Payment Verification & Ticket Issuance RPC
-- Locks order, transitions status pending -> demo_paid, issues N tickets.
-- If already demo_paid, returns existing tickets without creating duplicates.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.complete_vibepass_demo_payment(
  p_order_id UUID DEFAULT NULL,
  p_booking_reference TEXT DEFAULT NULL,
  p_actor_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_ticket_id UUID;
  v_ticket_hash TEXT;
  v_ticket_ids UUID[] := ARRAY[]::UUID[];
  v_i INTEGER;
BEGIN
  -- 1. Security check: Caller identity enforcement
  IF auth.role() = 'authenticated' THEN
    IF p_actor_user_id IS NOT NULL AND p_actor_user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Caller identity mismatch: cannot verify order belonging to another user' USING ERRCODE = '42501';
    END IF;
    p_actor_user_id := auth.uid();
  END IF;

  -- 2. Lock and fetch order
  IF p_order_id IS NOT NULL THEN
    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  ELSIF p_booking_reference IS NOT NULL THEN
    SELECT * INTO v_order FROM public.orders WHERE booking_reference = upper(trim(p_booking_reference)) FOR UPDATE;
  ELSE
    RAISE EXCEPTION 'Either order_id or booking_reference must be provided' USING ERRCODE = 'P0001';
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0001';
  END IF;

  -- 3. Verify caller ownership
  IF p_actor_user_id IS NOT NULL AND v_order.user_id <> p_actor_user_id THEN
    RAISE EXCEPTION 'Access denied. You do not own this order' USING ERRCODE = 'P0001';
  END IF;

  -- 4. IDEMPOTENCY: Check if already verified
  IF v_order.payment_status = 'demo_paid' THEN
    SELECT array_agg(id) INTO v_ticket_ids
    FROM public.issued_tickets
    WHERE order_id = v_order.id;

    RETURN jsonb_build_object(
      'already_verified', true,
      'order_id', v_order.id,
      'booking_reference', v_order.booking_reference,
      'payment_status', 'demo_paid',
      'quantity', v_order.quantity,
      'total_amount', v_order.total_amount,
      'ticket_ids', coalesce(v_ticket_ids, ARRAY[]::UUID[])
    );
  END IF;

  IF v_order.payment_status <> 'pending' THEN
    RAISE EXCEPTION 'Cannot verify payment for order with status %', v_order.payment_status USING ERRCODE = 'P0001';
  END IF;

  -- 5. Transition order status atomically
  UPDATE public.orders
  SET payment_status = 'demo_paid'
  WHERE id = v_order.id;

  -- 6. Issue unique tickets for purchased quantity
  FOR v_i IN 1..v_order.quantity LOOP
    v_ticket_hash := encode(gen_random_bytes(16), 'hex');

    INSERT INTO public.issued_tickets (
      order_id,
      tier_id,
      ticket_hash,
      is_checked_in
    ) VALUES (
      v_order.id,
      v_order.tier_id,
      v_ticket_hash,
      false
    )
    RETURNING id INTO v_ticket_id;

    v_ticket_ids := array_append(v_ticket_ids, v_ticket_id);
  END LOOP;

  RETURN jsonb_build_object(
    'already_verified', false,
    'order_id', v_order.id,
    'booking_reference', v_order.booking_reference,
    'payment_status', 'demo_paid',
    'quantity', v_order.quantity,
    'total_amount', v_order.total_amount,
    'ticket_ids', v_ticket_ids
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.complete_vibepass_demo_payment FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_vibepass_demo_payment TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_vibepass_demo_payment TO authenticated;

-- ============================================================================
-- 3. Atomic Ticket Check-in RPC
-- Locks ticket row, validates single-use check-in, prevents concurrent re-entry.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.check_in_vibepass_ticket(
  p_ticket_hash TEXT,
  p_caller_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ticket RECORD;
  v_order RECORD;
  v_event RECORD;
BEGIN
  IF p_ticket_hash IS NULL OR trim(p_ticket_hash) = '' THEN
    RAISE EXCEPTION 'Ticket hash is required' USING ERRCODE = 'P0001';
  END IF;

  -- Lock ticket row for update
  SELECT id, order_id, tier_id, ticket_hash, is_checked_in
  INTO v_ticket
  FROM public.issued_tickets
  WHERE ticket_hash = trim(p_ticket_hash)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ticket not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_ticket.is_checked_in THEN
    RAISE EXCEPTION 'Ticket has already been checked in. Entry denied' USING ERRCODE = 'P0001';
  END IF;

  -- Verify order status is demo_paid
  SELECT id, booking_reference, payment_status, customer_name
  INTO v_order
  FROM public.orders
  WHERE id = v_ticket.order_id;

  IF NOT FOUND OR v_order.payment_status <> 'demo_paid' THEN
    RAISE EXCEPTION 'Ticket is associated with an unpaid or cancelled order' USING ERRCODE = 'P0001';
  END IF;

  -- Mark ticket checked in atomically
  UPDATE public.issued_tickets
  SET is_checked_in = true
  WHERE id = v_ticket.id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Ticket successfully checked in! Entry approved.',
    'ticket_id', v_ticket.id,
    'ticket_hash', v_ticket.ticket_hash,
    'attendee', v_order.customer_name,
    'booking_reference', v_order.booking_reference
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_in_vibepass_ticket FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_in_vibepass_ticket TO service_role;

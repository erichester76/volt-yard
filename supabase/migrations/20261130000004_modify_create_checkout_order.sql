-- 20261130000004_modify_create_checkout_order.sql
-- Replaces public.create_checkout_order to support per‑line vehicle_id

-- Drop the old function
DROP FUNCTION IF EXISTS public.create_checkout_order(uuid, uuid, text, text, text);

-- Recreate the function
CREATE OR REPLACE FUNCTION public.create_checkout_order(
  p_cart_id uuid,
  p_vehicle_id uuid, -- kept for backward compatibility, unused
  p_location_text text,
  p_notes text,
  p_idempotency_key text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  order_id uuid;
  cart public.carts%ROWTYPE;
  total integer;
  payout integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$' THEN RAISE EXCEPTION 'Invalid idempotency key'; END IF;
  IF char_length(coalesce(p_location_text, '')) > 200 OR char_length(coalesce(p_notes, '')) > 2000 THEN RAISE EXCEPTION 'Input exceeds allowed length'; END IF;
  SELECT id INTO order_id FROM public.orders WHERE user_id = auth.uid() AND checkout_idempotency_key = p_idempotency_key;
  IF order_id IS NOT NULL THEN RETURN order_id; END IF;

  SELECT * INTO cart FROM public.carts WHERE id = p_cart_id AND user_id = auth.uid() AND status = 'active' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active cart not found'; END IF;

  IF p_vehicle_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.vehicle_catalog WHERE id = p_vehicle_id) THEN RAISE EXCEPTION 'Invalid vehicle'; END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.cart_items i
    JOIN public.catalog_products p ON p.id = i.product_id AND p.active
    WHERE i.cart_id = cart.id
  ) THEN RAISE EXCEPTION 'Cart has no available items'; END IF;

  -- Per‑line vehicle compatibility
  IF EXISTS (
    SELECT 1
    FROM public.cart_items i
    WHERE i.cart_id = cart.id
      AND i.vehicle_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.product_vehicle_compatibility c
        WHERE c.product_id = i.product_id
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.product_vehicle_compatibility c
        WHERE c.product_id = i.product_id
          AND c.vehicle_id = i.vehicle_id
      )
  ) THEN RAISE EXCEPTION 'Product is not compatible with vehicle'; END IF;

  SELECT sum(i.quantity * p.price_cents), sum(i.quantity * p.installer_payout_cents)
    INTO total, payout
    FROM public.cart_items i
    JOIN public.catalog_products p ON p.id = i.product_id AND p.active
    WHERE i.cart_id = cart.id;

  INSERT INTO public.orders (user_id, cart_id, amount_cents, retail_service_amount_cents, installer_payout_amount_cents, platform_margin_cents, checkout_idempotency_key)
    VALUES (auth.uid(), cart.id, total, total, payout, total - payout, p_idempotency_key)
    RETURNING id INTO order_id;

  INSERT INTO public.service_requests (order_id, cart_item_id, product_id, customer_id, vehicle_id, location_text, notes, quantity, retail_service_price_cents, installer_payout_cents, platform_margin_cents)
    SELECT order_id,
           i.id,
           i.product_id,
           auth.uid(),
           i.vehicle_id,
           NULLIF(trim(p_location_text), ''),
           NULLIF(trim(p_notes), ''),
           i.quantity,
           i.quantity * p.price_cents,
           i.quantity * p.installer_payout_cents,
           i.quantity * (p.price_cents - p.installer_payout_cents)
    FROM public.cart_items i
    JOIN public.catalog_products p ON p.id = i.product_id AND p.active
    WHERE i.cart_id = cart.id;

  RETURN order_id;
END; $$;

REVOKE ALL ON FUNCTION public.create_checkout_order(uuid, uuid, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_checkout_order(uuid, uuid, text, text, text) TO authenticated;

-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';

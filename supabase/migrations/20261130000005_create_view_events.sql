-- 20261130000005_create_view_events.sql
-- Records when a logged‑in user has viewed a product.
CREATE TABLE public.view_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.catalog_products(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now()
);

-- Index for quick lookup
CREATE INDEX view_events_user_product_idx ON public.view_events (user_id, product_id);

-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';

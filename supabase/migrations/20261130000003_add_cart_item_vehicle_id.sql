-- 20261130000003_add_cart_item_vehicle_id.sql
-- Adds a vehicle_id column to cart_items and updates RLS policies

alter table public.cart_items add column if not exists vehicle_id uuid references public.vehicle_catalog(id) on delete set null;

-- Index for fast lookups when filtering by vehicle
create index if not exists cart_items_vehicle_idx on public.cart_items (vehicle_id) where vehicle_id is not null;

-- Update RLS policy to allow setting vehicle_id
alter policy "Customers manage their cart items" on public.cart_items
  with check (
    exists (
      select 1 from public.carts where carts.id = cart_items.cart_id and carts.user_id = auth.uid() and carts.status = 'active'
    )
  );

-- Grant permission to update vehicle_id
alter table public.cart_items enable row level security;
alter policy "Customers manage their cart items" on public.cart_items
  using (
    exists (
      select 1 from public.carts where carts.id = cart_items.cart_id and carts.user_id = auth.uid() and carts.status = 'active'
    )
  );

-- Notify PostgREST to reload schema
notify pgrst, 'reload schema';

-- 20261209000000_add_cart_line_vehicle.sql
-- Lets each cart line carry its own vehicle and snapshots that vehicle onto the
-- paid service request. The order-level p_vehicle_id stays as a fallback so older
-- clients still assign one vehicle to every line.

alter table public.cart_items
  add column if not exists vehicle_id uuid references public.vehicle_catalog(id) on delete set null;

create index if not exists cart_items_vehicle_idx on public.cart_items (vehicle_id) where vehicle_id is not null;

create or replace function public.create_checkout_order(p_cart_id uuid, p_vehicle_id uuid, p_location_text text, p_notes text, p_idempotency_key text)
returns uuid language plpgsql security definer set search_path = public as $$
declare order_id uuid; cart public.carts%rowtype; total integer; payout integer;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$' then raise exception 'Invalid idempotency key'; end if;
  if char_length(coalesce(p_location_text, '')) > 200 or char_length(coalesce(p_notes, '')) > 2000 then raise exception 'Input exceeds allowed length'; end if;

  select id into order_id from public.orders where user_id = auth.uid() and checkout_idempotency_key = p_idempotency_key;
  if order_id is not null then return order_id; end if;

  select * into cart from public.carts where id = p_cart_id and user_id = auth.uid() and status = 'active' for update;
  if not found then raise exception 'Active cart not found'; end if;

  -- The order-level vehicle is still accepted as a fallback for lines without one.
  if p_vehicle_id is not null and not exists (select 1 from public.vehicle_catalog where id = p_vehicle_id) then raise exception 'Invalid vehicle'; end if;
  if exists (
    select 1 from public.cart_items i
    where i.cart_id = cart.id
      and i.vehicle_id is not null
      and not exists (select 1 from public.vehicle_catalog v where v.id = i.vehicle_id)
  ) then raise exception 'Invalid vehicle'; end if;

  if not exists (select 1 from public.cart_items i join public.catalog_products p on p.id=i.product_id and p.active where i.cart_id=cart.id) then raise exception 'Cart has no available items'; end if;

  -- A line is compatible when it has no compatibility rows, or the effective
  -- vehicle is one of them. The effective vehicle is the line's own value first,
  -- then the order-level fallback.
  if exists (
    select 1 from public.cart_items i
    where i.cart_id = cart.id
      and coalesce(i.vehicle_id, p_vehicle_id) is not null
      and exists (select 1 from public.product_vehicle_compatibility c where c.product_id=i.product_id)
      and not exists (
        select 1 from public.product_vehicle_compatibility c
        where c.product_id=i.product_id and c.vehicle_id=coalesce(i.vehicle_id, p_vehicle_id)
      )
  ) then raise exception 'Product is not compatible with vehicle'; end if;

  select sum(i.quantity * p.price_cents), sum(i.quantity * p.installer_payout_cents) into total, payout
  from public.cart_items i join public.catalog_products p on p.id=i.product_id and p.active where i.cart_id=cart.id;

  insert into public.orders (user_id,cart_id,amount_cents,retail_service_amount_cents,installer_payout_amount_cents,platform_margin_cents,checkout_idempotency_key)
  values (auth.uid(),cart.id,total,total,payout,total-payout,p_idempotency_key) returning id into order_id;

  insert into public.service_requests (order_id,cart_item_id,product_id,customer_id,vehicle_id,location_text,notes,quantity,retail_service_price_cents,installer_payout_cents,platform_margin_cents)
  select order_id,i.id,i.product_id,auth.uid(),coalesce(i.vehicle_id, p_vehicle_id),nullif(trim(p_location_text),''),nullif(trim(p_notes),''),i.quantity,i.quantity*p.price_cents,i.quantity*p.installer_payout_cents,i.quantity*(p.price_cents-p.installer_payout_cents)
  from public.cart_items i join public.catalog_products p on p.id=i.product_id and p.active where i.cart_id=cart.id;

  return order_id;
end; $$;

revoke all on function public.create_checkout_order(uuid,uuid,text,text,text) from public;
revoke execute on function public.create_checkout_order(uuid,uuid,text,text,text) from anon, authenticated;
grant execute on function public.create_checkout_order(uuid,uuid,text,text,text) to authenticated;

notify pgrst, 'reload schema';

-- 20261209000001_add_installation_options.sql
-- Links a catalog product to one or more installation services. Each option is
-- its own catalog product, so checkout snapshots its own price and payout when
-- the customer adds it as a separate cart line.

create table if not exists public.catalog_product_installation_options (
  product_id uuid not null references public.catalog_products(id) on delete cascade,
  installation_product_id uuid not null references public.catalog_products(id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (product_id, installation_product_id),
  check (product_id <> installation_product_id)
);

create index if not exists catalog_product_installation_options_service_idx
  on public.catalog_product_installation_options (installation_product_id);

-- An installation option must point at an active product in the services
-- category. Enforced as a trigger so it holds for inserts and updates on this
-- table and for later edits to the linked product.
create or replace function public.assert_installation_option()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (
    select 1 from public.catalog_products p
    join public.catalog_categories c on c.id = p.category_id
    where p.id = new.installation_product_id and p.active and c.slug = 'services'
  ) then
    raise exception 'installation option must be an active service';
  end if;
  return new;
end; $$;

drop trigger if exists catalog_product_installation_options_assert on public.catalog_product_installation_options;
create trigger catalog_product_installation_options_assert
  before insert or update on public.catalog_product_installation_options
  for each row execute function public.assert_installation_option();

create or replace function public.assert_installation_service_stays_valid()
returns trigger language plpgsql set search_path = public as $$
begin
  if exists (
    select 1 from public.catalog_product_installation_options o
    where o.installation_product_id = new.id
  ) and not exists (
    select 1 from public.catalog_categories c
    where c.id = new.category_id and c.slug = 'services'
  ) or (not new.active and exists (
    select 1 from public.catalog_product_installation_options o
    where o.installation_product_id = new.id
  )) then
    raise exception 'installation option must be an active service';
  end if;
  return new;
end; $$;

drop trigger if exists catalog_products_installation_option_guard on public.catalog_products;
create trigger catalog_products_installation_option_guard
  before update on public.catalog_products
  for each row execute function public.assert_installation_service_stays_valid();

alter table public.catalog_product_installation_options enable row level security;

create policy "Public reads installation options" on public.catalog_product_installation_options for select using (true);
create policy "Admins manage installation options" on public.catalog_product_installation_options for all using (public.is_admin()) with check (public.is_admin());

revoke all on function public.assert_installation_option() from public;
revoke execute on function public.assert_installation_option() from anon, authenticated;
revoke all on function public.assert_installation_service_stays_valid() from public;
revoke execute on function public.assert_installation_service_stays_valid() from anon, authenticated;

notify pgrst, 'reload schema';

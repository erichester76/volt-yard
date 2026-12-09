-- 20261209000003_add_profile_item_views.sql
-- Signed-in view events for teaser personalization. Rows hold an item type and
-- slug only. Each person can read and write their own rows, and a trigger keeps
-- the newest 50.

create table if not exists public.profile_item_views (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('product', 'resource', 'topic')),
  item_key text not null check (char_length(item_key) between 1 and 180),
  viewed_at timestamptz not null default now(),
  unique (user_id, item_type, item_key)
);

create index if not exists profile_item_views_user_idx
  on public.profile_item_views (user_id, viewed_at desc);

create or replace function public.cap_profile_item_views()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.profile_item_views
  where user_id = new.user_id
    and id in (
      select id from public.profile_item_views
      where user_id = new.user_id
      order by viewed_at desc
      offset 50
    );
  return null;
end; $$;

drop trigger if exists profile_item_views_cap on public.profile_item_views;
create trigger profile_item_views_cap
  after insert or update on public.profile_item_views
  for each row execute function public.cap_profile_item_views();

alter table public.profile_item_views enable row level security;

create policy "Users read their item views" on public.profile_item_views for select using (user_id = auth.uid());
create policy "Users insert their item views" on public.profile_item_views for insert with check (user_id = auth.uid());
create policy "Users update their item views" on public.profile_item_views for update using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on function public.cap_profile_item_views() from public;
revoke execute on function public.cap_profile_item_views() from anon, authenticated;

notify pgrst, 'reload schema';

-- 20261130000002_add_featured_flags.sql
-- Adds an is_featured boolean column to catalog_products, resources, community_topics.
-- Creates partial indexes for fast featured lookups used by teasers and catalog.

alter table public.catalog_products add column if not exists is_featured boolean not null default false;
alter table public.resources add column if not exists is_featured boolean not null default false;
alter table public.community_topics add column if not exists is_featured boolean not null default false;

-- Partial indexes for featured items
create index if not exists catalog_products_featured_idx on public.catalog_products (is_featured, name) where active and is_featured;
create index if not exists resources_featured_idx on public.resources (is_featured, published_at desc) where is_published and is_featured;
create index if not exists community_topics_featured_idx on public.community_topics (is_featured, score desc) where moderation_state = 'published' and is_featured;

-- Ensure public API reflects new columns
notify pgrst, 'reload schema';

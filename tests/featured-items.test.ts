import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

const read = (path: string) => fs.readFileSync(path, 'utf8');

test('migration adds is_featured columns', () => {
  const sql = read('supabase/migrations/20261130000002_add_featured_flags.sql');
  assert(sql.includes('alter table public.catalog_products add column if not exists is_featured'));
  assert(sql.includes('alter table public.resources add column if not exists is_featured'));
  assert(sql.includes('alter table public.community_topics add column if not exists is_featured'));
});

test('home-teasers orders by featured first', () => {
  const src = read('app/home-teasers.tsx');
  assert(src.includes('if (a.is_featured !== b.is_featured)'));
});

test('catalog page removes PageHeader', () => {
  const src = read('app/catalog/page.tsx');
  assert(!src.includes('PageHeader'));
});

test('catalog page defines featuredProducts state', () => {
  const src = read('app/catalog/page.tsx');
  assert(src.includes('const [featuredProducts'));
});

test('catalog page includes is_featured in query', () => {
  const src = read('app/catalog/page.tsx');
  assert(src.includes('is_featured,'));
});

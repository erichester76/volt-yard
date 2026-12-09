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
  const src = read('lib/teaser-rank.ts');
  assert(src.includes('left.featured !== right.featured'));
  assert(read('app/home-teasers.tsx').includes('rankTeasers'));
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

test('catalog admin has one featured control', () => {
  const src = read('app/admin/catalog/page.tsx');
  assert.equal(src.split('Featured').length - 1, 1);
  assert(src.includes('Featured in teasers and the store page'));
});

test('admins can feature a resource', () => {
  const src = read('app/admin/resources/page.tsx');
  const nav = read('app/portal-navigation.tsx');
  assert(src.includes('from("resources")'));
  assert(src.includes('is_featured'));
  assert(src.includes('Unfeature'));
  assert(nav.includes('/admin/resources'));
});

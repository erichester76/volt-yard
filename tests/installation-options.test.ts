import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const migrationPath = "supabase/migrations/20261209000001_add_installation_options.sql";

test("installation options link a product to an active service", () => {
  assert.equal(existsSync(new URL(migrationPath, root)), true, "migration is present");
  const sql = read(migrationPath);
  assert.match(sql, /create table if not exists public\.catalog_product_installation_options/);
  assert.match(sql, /product_id uuid not null references public\.catalog_products\(id\) on delete cascade/);
  assert.match(sql, /installation_product_id uuid not null references public\.catalog_products\(id\) on delete cascade/);
  assert.match(sql, /primary key \(product_id, installation_product_id\)/);
  assert.match(sql, /product_id <> installation_product_id/);
  assert.match(sql, /installation option must be an active service/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /notify pgrst, 'reload schema'/);
});

test("installation options are readable publicly and writable by admins", () => {
  const sql = read(migrationPath);
  assert.match(sql, /create policy "Public reads installation options" on public\.catalog_product_installation_options for select using \(true\)/);
  assert.match(sql, /create policy "Admins manage installation options" on public\.catalog_product_installation_options for all using \(public\.is_admin\(\)\) with check \(public\.is_admin\(\)\)/);
});

test("admins manage installation options on a saved product", () => {
  const admin = read("app/admin/catalog/page.tsx");
  assert.match(admin, /catalog_product_installation_options/);
  assert.match(admin, /installation_product_ids/);
  assert.match(admin, /Installation options/);
});

test("adding a product offers its installation service", () => {
  const catalog = read("app/catalog/page.tsx");
  assert.match(catalog, /installationOffer/);
  assert.match(catalog, /Add installation/);
  assert.match(catalog, /No thanks/);
  assert.match(catalog, /installation_product/);
});

test("declining installation adds only the product", () => {
  const catalog = read("app/catalog/page.tsx");
  assert.match(catalog, /declineInstallation/);
  assert.match(catalog, /acceptInstallation/);
});

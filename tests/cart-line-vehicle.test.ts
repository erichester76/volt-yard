import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const migrationPath = "supabase/migrations/20261209000000_add_cart_line_vehicle.sql";

test("cart items carry an optional per-line vehicle", () => {
  assert.equal(existsSync(new URL(migrationPath, root)), true, "migration is present");
  const sql = read(migrationPath);
  assert.match(sql, /alter table public\.cart_items\s+add column if not exists vehicle_id uuid references public\.vehicle_catalog\(id\) on delete set null/);
  assert.match(sql, /create index if not exists cart_items_vehicle_idx on public\.cart_items \(vehicle_id\) where vehicle_id is not null/);
});

test("checkout order snapshots a vehicle per line with an order-level fallback", () => {
  const sql = read(migrationPath);
  assert.match(sql, /create or replace function public\.create_checkout_order\(/);
  assert.match(sql, /coalesce\(i\.vehicle_id, p_vehicle_id\)/);
  assert.match(sql, /insert into public\.service_requests[\s\S]*?vehicle_id/);
  assert.match(sql, /not compatible with vehicle/);
  assert.match(sql, /Invalid vehicle/);
});

test("checkout order keeps its idempotency and grant boundary", () => {
  const sql = read(migrationPath);
  assert.match(sql, /checkout_idempotency_key = p_idempotency_key/);
  assert.match(sql, /set search_path = public/);
  assert.match(sql, /revoke all on function public\.create_checkout_order\(uuid,uuid,text,text,text\) from public/);
  assert.match(sql, /revoke execute on function public\.create_checkout_order\(uuid,uuid,text,text,text\) from anon, authenticated/);
  assert.match(sql, /grant execute on function public\.create_checkout_order\(uuid,uuid,text,text,text\) to authenticated/);
  assert.match(sql, /notify pgrst, 'reload schema'/);
});

test("checkout API validates the vehicle on every cart line", () => {
  const api = read("app/api/checkout/route.ts");
  assert.match(api, /cart_items"\)\.select\("id,quantity,vehicle_id,/);
  assert.match(api, /vehicle_id: string \| null/);
  assert.match(api, /effectiveVehicleId/);
  assert.match(api, /not compatible with the selected vehicle/);
});

test("cart lets the shopper choose a vehicle per line", () => {
  const cart = read("app/cart/page.tsx");
  assert.match(cart, /vehicle_id/);
  assert.match(cart, /setItemVehicle/);
  assert.match(cart, /value=\{item\.vehicle_id \?\? ""\}/);
});

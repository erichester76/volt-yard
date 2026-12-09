import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const migrationPath = "supabase/migrations/20261209000002_move_postgis_to_extensions.sql";

test("postgis moves out of the exposed public schema", () => {
  assert.equal(existsSync(new URL(migrationPath, root)), true, "migration is present");
  const sql = read(migrationPath);
  assert.match(sql, /create extension postgis with schema extensions version ''3\.3\.7''/);
  assert.match(sql, /drop extension postgis cascade/);
  assert.doesNotMatch(sql, /alter extension postgis set schema/i);
  assert.match(sql, /insert into extensions\.spatial_ref_sys/);
  assert.match(sql, /notify pgrst, 'reload schema'/);
});

test("directory search keeps working after the move", () => {
  const sql = read(migrationPath);
  assert.match(sql, /create index if not exists shops_coordinates_idx on public\.shops using gist/);
  assert.match(sql, /alter function public\.nearby_shops\(double precision, double precision, integer, text, text, integer, uuid, uuid, integer, integer\)\s+set search_path = public, extensions/);
  assert.match(sql, /alter function public\.shops_by_location\(text, text, text, integer, uuid, uuid, integer, integer\)\s+set search_path = public, extensions/);
});

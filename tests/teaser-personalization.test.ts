import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { rankTeasers, vehicleFit } from "../lib/teaser-rank";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const migrationPath = "supabase/migrations/20261209000003_add_profile_item_views.sql";

test("a garage vehicle ranks compatible upgrades ahead of unrelated ones", () => {
  const garage = new Set(["model-3"]);
  const ranked = rankTeasers([
    { key: "unrelated", featured: true, fit: vehicleFit(["model-s"], garage), rank: 0 },
    { key: "universal", featured: false, fit: vehicleFit([], garage), rank: 1 },
    { key: "model-3-frunk", featured: false, fit: vehicleFit(["model-3"], garage), rank: 2 },
  ], { personalizeVehicle: true, viewed: new Set() });
  assert.deepEqual(ranked.map((item) => item.key), ["model-3-frunk", "universal", "unrelated"]);
});

test("recently viewed items leave the top of the strip", () => {
  const ranked = rankTeasers([
    { key: "opened", featured: true, fit: "match" as const, rank: 0 },
    { key: "fresh", featured: false, fit: "other" as const, rank: 1 },
  ], { personalizeVehicle: false, viewed: new Set(["opened"]) });
  assert.equal(ranked[0]?.key, "fresh");
});

test("anonymous visitors keep featured-first ordering", () => {
  const ranked = rankTeasers([
    { key: "plain", featured: false, fit: "match" as const, rank: 0 },
    { key: "featured", featured: true, fit: "other" as const, rank: 1 },
  ], { personalizeVehicle: false, viewed: new Set() });
  assert.equal(ranked[0]?.key, "featured");
});

test("view events are private, bounded, and recorded from opened items", () => {
  assert.equal(existsSync(new URL(migrationPath, root)), true);
  const sql = read(migrationPath);
  assert.match(sql, /create table if not exists public\.profile_item_views/);
  assert.match(sql, /item_type text not null check \(item_type in \('product', 'resource', 'topic'\)\)/);
  assert.match(sql, /unique \(user_id, item_type, item_key\)/);
  assert.match(sql, /offset 50/);
  assert.match(sql, /user_id = auth\.uid\(\)/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke execute on function public\.cap_profile_item_views\(\) from anon, authenticated/);
  assert.match(read("app/catalog/page.tsx"), /recordItemView\([\s\S]*"product"/);
  assert.match(read("app/library/[slug]/page.tsx"), /recordItemView\([\s\S]*"resource"/);
  assert.match(read("app/community/[slug]/page.tsx"), /recordItemView\([\s\S]*"topic"/);
  assert.match(read("app/home-teasers.tsx"), /rankTeasers/);
  assert.match(read("app/home-teasers.tsx"), /profile_item_views/);
  assert.match(read("app/home-teasers.tsx"), /profile_vehicles/);
});

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

test("vendor image import script exists and stays bounded", () => {
  assert.equal(existsSync(new URL("scripts/import-product-images.mjs", root)), true, "import script is present");
  const script = read("scripts/import-product-images.mjs");
  assert.match(script, /maxImagesPerProduct = 3/);
  assert.match(script, /10 \* 1024 \* 1024/);
  assert.match(script, /catalog-product-images/);
  assert.match(script, /SUPABASE_SECRET_KEY/);
  assert.doesNotMatch(script, /sk-[a-zA-Z0-9]/);
});

test("vendor image manifest covers the imported catalog products", () => {
  const script = read("scripts/import-product-images.mjs");
  const manifestMatch = script.match(/const manifest = \{[\s\S]*?\n\};/);
  assert.ok(manifestMatch, "manifest is defined");
  const manifestSlugs = [...manifestMatch[0].matchAll(/"(evoffer|ohmmu)-[a-z0-9-]+"/g)].map((m) => m[0].slice(1, -1));

  const expected = new Set<string>();
  for (const migration of ["20261123000000_add_evoffer_top_seller_upgrades.sql", "20261123000001_add_ohmmu_tesla_12v_batteries.sql"]) {
    const sql = read(`supabase/migrations/${migration}`);
    for (const m of sql.matchAll(/\('(evoffer|ohmmu)-[a-z0-9-]+',/g)) expected.add(m[1]);
  }
  for (const slug of expected) assert.ok(manifestSlugs.includes(slug), `${slug} is in the image manifest`);
});

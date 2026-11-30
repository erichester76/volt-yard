import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const catalog = readFileSync(new URL("../app/catalog/page.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("catalog sorts by name and price", () => {
  assert.match(catalog, /value="name"/);
  assert.match(catalog, /value="price-asc"/);
  assert.match(catalog, /value="price-desc"/);
  assert.match(catalog, /left\.name\.localeCompare\(right\.name\)/);
  assert.match(catalog, /left\.price_cents - right\.price_cents/);
  assert.match(catalog, /right\.price_cents - left\.price_cents/);
});

test("catalog cards show vehicle compatibility chips", () => {
  assert.match(catalog, /catalog-card-fit/);
  assert.match(catalog, /fitLabels\.slice\(0, 3\)/);
  assert.match(catalog, /\+\{fitLabels\.length - 3\} \{t\("catalog\.more", "more"\)\}/);
  assert.match(css, /\.catalog-card-fit \{/);
});

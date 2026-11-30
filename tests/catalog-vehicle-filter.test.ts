import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const catalog = readFileSync(new URL("../app/catalog/page.tsx", import.meta.url), "utf8");

test("catalog offers a garage vehicle compatibility filter", () => {
  assert.match(catalog, /from\("profile_vehicles"\)/);
  assert.match(catalog, /vehicle:vehicle_catalog\(id,make,model,model_year\)/);
  assert.match(catalog, /vehicleFilterId/);
  assert.match(catalog, /!product\.product_vehicle_compatibility\.length \|\| product\.product_vehicle_compatibility\.some\(\(row\) => row\.vehicle\?\.id === vehicleFilterId\)/);
  assert.match(catalog, /t\("catalog\.all_vehicles", "All vehicles"\)/);
});

test("vehicle filter only appears for signed-in owners with a garage", () => {
  assert.match(catalog, /garage\.length > 0 &&/);
  assert.match(catalog, /if \(!auth\.user\) return;/);
});

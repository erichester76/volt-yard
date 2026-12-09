import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

test("cart shows a totals summary with gift credit and a membership placeholder", () => {
  const cart = read("app/cart/page.tsx");
  assert.match(cart, /Subtotal/);
  assert.match(cart, /Gift credit/);
  assert.match(cart, /Estimated total/);
  assert.match(cart, /planned and not yet available/i);
});

test("cart shows a store-routing empty state", () => {
  const cart = read("app/cart/page.tsx");
  assert.match(cart, /empty-cart/);
  assert.match(cart, /\/catalog\?view=services/);
  assert.match(cart, /\/catalog\?view=upgrades/);
});

test("cart applies quantity and removal optimistically", () => {
  const cart = read("app/cart/page.tsx");
  assert.match(cart, /setItems\(\(current\) => current\.map/);
  assert.match(cart, /setItems\(\(current\) => current\.filter/);
  assert.match(cart, /setItems\(\(current\) => current\.map\(\(item\) => item\.id === itemId/);
});

test("cart reads the signed-in gift-credit balance", () => {
  const cart = read("app/cart/page.tsx");
  assert.match(cart, /\/api\/gift-cards\/balance/);
  assert.match(cart, /remainingCents/);
});

test("gift-credit balance is authenticated and bounded", () => {
  assert.equal(existsSync(new URL("app/api/gift-cards/balance/route.ts", root)), true);
  const route = read("app/api/gift-cards/balance/route.ts");
  assert.match(route, /bearerToken\(request\)/);
  assert.match(route, /claimed_by/);
  assert.match(route, /remaining_cents/);
  assert.match(route, /cache-control": "no-store"/);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const cart = readFileSync(new URL("../app/cart/page.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("cart lines support quantity steppers within the database bound", () => {
  assert.match(cart, /setQuantity/);
  assert.match(cart, /Math\.min\(10, Math\.max\(1, quantity\)\)/);
  assert.match(cart, /aria-label=\{`Decrease \$\{item\.product\?\.name \?\? "item"\} quantity`\}/);
  assert.match(cart, /aria-label=\{`Increase \$\{item\.product\?\.name \?\? "item"\} quantity`\}/);
  assert.match(cart, /disabled=\{item\.quantity <= 1\}/);
  assert.match(cart, /disabled=\{item\.quantity >= 10\}/);
});

test("quantity steppers are styled and announce changes politely", () => {
  assert.match(cart, /aria-live="polite"/);
  assert.match(css, /\.cart-quantity \{/);
  assert.match(css, /\.cart-quantity button:disabled/);
});

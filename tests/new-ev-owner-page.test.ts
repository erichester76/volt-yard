import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { isGatedPath } from "../lib/account-gate";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

test("new EV owners get a public landing beside purchase research", () => {
  assert.equal(existsSync(new URL("app/new-ev-owner/page.tsx", root)), true);
  assert.equal(existsSync(new URL("app/[locale]/new-ev-owner/page.tsx", root)), true);
  const page = read("app/new-ev-owner/page.tsx");
  const home = read("app/page.tsx");
  assert.equal(isGatedPath("/new-ev-owner"), false);
  assert.equal(isGatedPath("/fr/new-ev-owner"), false);
  assert.match(home, /"\/new-ev-owner"/);
  assert.match(read("app/gift-landing/gift-landing-view.tsx"), /href="\/new-ev-owner"/);
  for (const href of ["/resources", "/community", "/catalog?view=services", "/catalog?view=upgrades"]) {
    assert.match(page, new RegExp(href.replace("?", "\\?")));
  }
});

test("new-owner landing does not claim reviews, scheduling, matching, or inspections", () => {
  const page = read("app/new-ev-owner/page.tsx");
  assert.match(page, /Vehicle reviews, scheduling, automatic matching, and inspection booking are not available yet/);
  assert.match(page, /Nothing here books a visit or assigns a shop/);
  assert.doesNotMatch(page, /book your appointment|we will automatically match|inspection is available|read our vehicle reviews/i);
});

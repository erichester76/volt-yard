import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

const pages = [
  "app/shops/page.tsx",
  "app/catalog/page.tsx",
  "app/community/page.tsx",
  "app/resource-index.tsx",
  "app/membership-plans.tsx",
  "app/ev-purchase-research/page.tsx",
  "app/new-ev-owner/page.tsx",
  "app/black-friday/page.tsx",
  "app/partnership/page.tsx",
];

test("public sub pages render copy through the in-place editor", () => {
  for (const page of pages) {
    assert.match(read(page), /Copy/, `${page} uses Copy`);
  }
  assert.match(read("app/shops/page.tsx"), /useLocalizedContent/);
  assert.match(read("app/catalog/page.tsx"), /k="catalog\.tab_all"/);
  assert.doesNotMatch(read("app/catalog/page.tsx"), /catalog\.\$\{view\}\.eyebrow/);
  assert.match(read("app/membership-plans.tsx"), /AccentCopy/);
  assert.match(read("app/resource-index.tsx"), /k=\{`resources\.\$\{type\}\.title`\}/);
});

test("sub page copy keys have localized values in the migration", () => {
  const migration = read("supabase/migrations/20261130000000_localize_subpage_copy.sql");
  for (const key of ["shops.title", "catalog.tab_all", "community.ask_action", "resources.read_more", "pricing.accent", "research.title", "gift.delivery_buyer", "partnership.intro", "chrome.nav.store"]) {
    for (const locale of ["en", "de", "fr", "es"]) {
      assert.match(migration, new RegExp(`'${key.replace(".", "\\.")}','${locale}',`), `${key} ${locale}`);
    }
  }
  assert.match(migration, /on conflict \(content_key, locale\) do update set value = excluded\.value/);
});

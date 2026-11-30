import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

test("resources hub exists with localized route wrapper", () => {
  for (const path of ["app/resources/page.tsx", "app/[locale]/resources/page.tsx"]) {
    assert.equal(existsSync(new URL(path, root)), true, `${path} is present`);
  }
  const page = read("app/resources/page.tsx");
  for (const href of ["/tutorials", "/journal", "/release-notes", "/ev-purchase-research"]) {
    assert.match(page, new RegExp(`href="${href}"`));
  }
  assert.match(page, /Copy k="resources\.hub\.title"/);
});

test("chrome exposes the resources hub in header and footer", () => {
  const chrome = read("app/site-chrome.tsx");
  const header = chrome.slice(0, chrome.indexOf("site-footer") + 1);
  const footer = chrome.slice(chrome.indexOf("site-footer"));
  assert.match(header, /localHref\("\/resources"\)/);
  assert.match(footer, /localHref\("\/resources"\)/);
  assert.match(chrome, /t\("chrome\.nav\.resources", "Resources"\)/);
});

test("resources hub copy is localized in the migration", () => {
  const migration = read("supabase/migrations/20261130000001_add_resources_hub.sql");
  for (const key of ["chrome.nav.resources", "resources.hub.title", "resources.hub.tutorials_action", "resources.hub.research_copy"]) {
    for (const locale of ["en", "de", "fr", "es"]) {
      assert.match(migration, new RegExp(`'${key.replace(".", "\\.")}','${locale}',`));
    }
  }
});

test("resource cards are formatted as a styled grid, not a bare list", () => {
  const css = read("app/globals.css");
  assert.match(css, /\.resource-grid \{[\s\S]*display: grid;/);
  assert.match(css, /\.resource-card \{[\s\S]*display: flex/);
  assert.match(css, /\.resource-card \{[\s\S]*border: 1px solid var\(--line\)/);
  assert.match(css, /\.resource-card > a \{[\s\S]*margin-top: auto/);
  const mobile = css.slice(css.indexOf("(max-width: 700px)"));
  assert.match(mobile, /\.resource-grid[^}]*grid-template-columns: 1fr/);
});

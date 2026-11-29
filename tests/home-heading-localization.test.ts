import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const home = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const heading = readFileSync(new URL("../app/heading-accent.tsx", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20261008000003_localize_community_first_home.sql", import.meta.url), "utf8");

test("home heading uses a translator-controlled accent token", () => {
  assert.match(home, /AccentCopy titleKey="home\.title" titleFallback="Everything EV, in one place\. \{\{accent\}\}" accentKey="home\.title_accent" accentFallback="Finally\."/);
  assert.match(readFileSync(new URL("../app/copy-edit.tsx", import.meta.url), "utf8"), /LocalizedHeadingAccent text=\{title\} accent=\{accent\}/);
  assert.match(heading, /const marker = "\{\{accent\}\}"/);
  assert.match(heading, /if \(after === undefined\) return <>\{text\}<\/>/);
  assert.match(heading, /className="heading-accent heading-accent-italic"/);
  assert.match(migration, /\('home\.title_accent','en','faster'\)/);
  assert.match(migration, /\('home\.title','fr','Accédez \{\{accent\}\} à une réponse utile\.'/);
});

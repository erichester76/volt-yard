import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("in-place copy editing is admin-only and writes published localized text", () => {
  const editor = read("../app/copy-edit.tsx");
  const chrome = read("../app/site-chrome.tsx");
  const home = read("../app/page.tsx");
  assert.match(editor, /from\("localized_content"\)\.upsert/);
  assert.match(editor, /is_published: true/);
  assert.match(editor, /if \(!editing\) return <>\{value\}<\/>/);
  assert.match(chrome, /account\?\.isAdmin && editingCopy/);
  assert.match(chrome, /Edit copy/);
  assert.match(home, /<Copy k="home.intro"/);
  assert.doesNotMatch(editor, /dangerouslySetInnerHTML/);
});

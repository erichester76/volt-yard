import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const home = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const teasers = readFileSync(new URL("../app/home-teasers.tsx", import.meta.url), "utf8");

test("home peeks at upgrades, videos, and active conversations", () => {
  assert.match(home, /<HomeTeasers \/>/);
  assert.ok(home.indexOf("<HomeTeasers />") < home.indexOf('className="home-pathways"'), "teasers should precede the journey cards");
  assert.match(teasers, /eq\("type", "video"\)/);
  assert.match(teasers, /moderation_state", \["published", "locked"\]/);
  assert.match(teasers, /href=\{`\/catalog\?view=upgrades&product=/);
  assert.match(teasers, /href=\{`\/library\/\$\{item\.slug\}`\}/);
  assert.match(teasers, /href=\{`\/community\/\$\{item\.slug\}`\}/);
  assert.doesNotMatch(teasers, /book your appointment|vehicle reviews/i);
});

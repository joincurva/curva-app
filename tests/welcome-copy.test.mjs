import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { continueLabel } from "../lib/welcome-copy.ts";

test("pinned next step counts picks and never promises tickets or prices", () => {
  assert.deepEqual(continueLabel(1, false), { button: "Continue · 1 pick", hint: "Next: see when their sales open. Free." });
  assert.equal(continueLabel(3, false).button, "Continue · 3 picks");
  assert.equal(continueLabel(2, true).button, "Done · following 2");
  for (const n of [1, 2, 5]) for (const s of [true, false]) {
    const { button, hint } = continueLabel(n, s);
    assert.doesNotMatch(`${button} ${hint}`, /guarantee|never overpay|cheap|save \$|get tickets/i);
  }
});

test("welcome pins the next step outside the scroll once a fan picks someone", () => {
  const src = readFileSync(new URL("../app/welcome.tsx", import.meta.url), "utf8");
  const scrollEnd = src.lastIndexOf("</ScrollView>");
  const bar = src.indexOf("style={[s.bar");
  assert.ok(scrollEnd > 0 && bar > scrollEnd, "the Continue bar sits after the ScrollView, so it stays on screen");
  assert.match(src, /continueLabel\(follows\.length/);
});

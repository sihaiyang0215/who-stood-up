import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";

const g = JSON.parse(readFileSync(new URL("../data/firearms.json", import.meta.url), "utf8"));
const both = (v, where) => {
  assert.ok(v && typeof v.en === "string" && typeof v.zh === "string", `${where}: needs en and zh`);
  assert.equal(!v.en, !v.zh, `${where}: en and zh must both be filled or both empty`);
};
const official = (list, where) => {
  assert.ok(Array.isArray(list) && list.length, `${where}: needs sources`);
  for (const s of list) assert.match(s.url, /^https:\/\//, `${where}: source url`);
};

test("firearm guide: federal section is complete", () => {
  assert.match(g.checked, /^\d{4}-\d{2}-\d{2}$/);
  for (const k of ["who", "age", "process", "prohibited", "visa", "travel"]) {
    both(g.federal[k], `federal.${k}`);
    assert.ok(g.federal[k].en, `federal.${k} is empty`);
  }
  official(g.federal.sources, "federal");
});

test("firearm guide: every state has the fields the page shows", () => {
  assert.ok(g.states.length > 0);
  const ids = new Set();
  for (const s of g.states) {
    assert.match(s.id, /^[a-z]{2}$/);
    assert.ok(!ids.has(s.id), `duplicate ${s.id}`); ids.add(s.id);
    assert.ok(["strict", "moderate", "permissive"].includes(s.level), `${s.id}.level`);
    for (const k of ["name", "highlight", "handgun", "long_gun", "carry", "weapons", "places"]) {
      both(s[k], `${s.id}.${k}`);
      assert.ok(s[k].en, `${s.id}.${k} is empty`);
    }
    both(s.status, `${s.id}.status`);
    official(s.sources, s.id);
  }
});

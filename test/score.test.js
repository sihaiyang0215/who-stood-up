const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const S = require("../assets/score.js");

const inc = (officials, records, silence = []) => ({ day0: "2026-01-01", officials, records, silence_checked: silence });
const rec = (o) => ({ status: "verified", source: "https://example.com", ...o });
const score = (o, i) => S.scoreOfficial(o, i);

test("party never changes the score", () => {
  const records = [rec({ official: "x", type: "W", condemn: 3, demand: 1, date: "2026-01-02" })];
  const d = score({ id: "x", tier: "B", party: "D" }, inc([], records));
  const r = score({ id: "x", tier: "B", party: "R" }, inc([], records));
  assert.deepStrictEqual(d, r);
});

test("condemnation and demand each take their best two statements", () => {
  const i = inc([], [
    rec({ official: "x", type: "W", condemn: 1, date: "2026-01-02" }),
    rec({ official: "x", type: "W", condemn: 3, date: "2026-01-02" }),
    rec({ official: "x", type: "W", condemn: 1, demand: 2, date: "2026-01-02" }),
  ]);
  // Condemnation: 9 and 2 count (the third, also 2, does not); demand: 8.
  assert.strictEqual(score({ id: "x", tier: "B" }, i).total, 9 + 2 + 8);
});

test("platitudes score nothing; mourning still scores 2", () => {
  const plat = inc([], [rec({ official: "x", type: "W", condemn: 1, platitude: true, date: "2026-01-02" })]);
  const mourn = inc([], [rec({ official: "x", type: "W", condemn: 1, date: "2026-01-02" })]);
  assert.strictEqual(score({ id: "x", tier: "B" }, plat).total, 0);
  assert.strictEqual(score({ id: "x", tier: "B" }, mourn).total, 2);
  assert.strictEqual(score({ id: "x", tier: "P" }, plat).total, 0);
  // A statement with a demand is never a platitude.
  const bad = inc([], [rec({ official: "x", type: "W", condemn: 1, demand: 1, platitude: true, date: "2026-01-02" })]);
  assert.throws(() => score({ id: "x", tier: "B" }, bad));
});

test("mourning scores far below condemnation", () => {
  const gloss = inc([], [rec({ official: "x", type: "W", condemn: 1, date: "2026-01-02" })]);
  const strong = inc([], [rec({ official: "x", type: "W", condemn: 4, date: "2026-01-02" })]);
  assert.strictEqual(score({ id: "x", tier: "B" }, gloss).total, 2);
  assert.strictEqual(score({ id: "x", tier: "B" }, strong).total, 12);
  assert.strictEqual(score({ id: "x", tier: "A" }, gloss).total, 1);
});

test("tier A gets half credit for words, full for action", () => {
  const i = inc([], [
    rec({ official: "x", type: "W", condemn: 4, demand: 2, date: "2026-01-02" }),
    rec({ official: "x", type: "A", kind: "formal", date: "2026-01-05" }),
  ]);
  assert.strictEqual(score({ id: "x", tier: "A" }, i).total, 10 + 15);
  assert.strictEqual(score({ id: "x", tier: "B" }, i).total, 20 + 15);
});

test("silence penalty only for confirmed politicians, never public figures", () => {
  const i = inc([], [], ["a", "p"]);
  assert.strictEqual(score({ id: "a", tier: "A" }, i).total, -20);
  assert.strictEqual(score({ id: "p", tier: "P" }, i).total, 0);
  assert.strictEqual(score({ id: "u", tier: "A" }, i).checked, false);
});

test("deductions: blame, excuses and false claims only", () => {
  const i = inc([], [rec({ official: "x", type: "D", kind: "blame", date: "2026-01-02" }), rec({ official: "x", type: "D", kind: "false_claim", date: "2026-01-02" })]);
  assert.strictEqual(score({ id: "x", tier: "C" }, i).total, -45);
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], [rec({ official: "x", type: "D", kind: "excuse", date: "2026-01-02" })])).total, -20);
  assert.throws(() => score({ id: "x", tier: "C" }, inc([], [rec({ official: "x", type: "D", kind: "exploit", date: "2026-01-02" })])));
});

test("public figures: words x2, sustained voice, action cap 35", () => {
  const w = (date) => rec({ official: "x", type: "W", condemn: 4, demand: 2, date });
  assert.strictEqual(score({ id: "x", tier: "P" }, inc([], [w("2026-01-02")])).total, 40);
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], [w("2026-01-02")])).total, 20);
  const many = ["2026-01-02", "2026-01-02", "2026-01-03", "2026-01-04"].map(w);
  assert.strictEqual(score({ id: "x", tier: "P" }, inc([], many)).S, 4);
  const lots = Array.from({ length: 9 }, (_, k) => w(`2026-01-0${k + 1}`));
  assert.strictEqual(score({ id: "x", tier: "P" }, inc([], lots)).S, 10);
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], lots)).S, 0);
});

test("claims are ignored; unverified records count", () => {
  const claim = inc([], [{ official: "x", type: "W", condemn: 4, demand: 2, date: "2026-01-02", status: "claim" }]);
  assert.strictEqual(score({ id: "x", tier: "B" }, claim).total, 0);
  const unverified = inc([], [{ official: "x", type: "W", condemn: 4, demand: 2, date: "2026-01-02", status: "unverified" }]);
  assert.strictEqual(score({ id: "x", tier: "B" }, unverified).total, 20);
  const excluded = inc([], [{ official: "x", type: "A", kind: "organize", date: "2026-01-02", status: "excluded" }]);
  assert.strictEqual(score({ id: "x", tier: "B" }, excluded).total, 0);
});

test("totals keep one decimal", () => {
  // Tier A: 13 words points x 0.5 = 6.5; a light visit on day 1 = 4 x 0.25 = 1.
  const i = inc([], [
    rec({ official: "x", type: "W", condemn: 3, demand: 1, date: "2026-01-02" }),
    rec({ official: "x", type: "P", light: true, date: "2026-01-02" }),
  ]);
  assert.strictEqual(score({ id: "x", tier: "A" }, i).total, 7.5);
  // 20.25 rounds to 20.3, not 20.2.
  const j = inc([], [rec({ official: "x", type: "A", kind: "resource", under_pressure: true, date: "2026-01-02" }),
    rec({ official: "x", type: "W", condemn: 3, demand: 0, date: "2026-01-02" })]);
  assert.strictEqual(score({ id: "x", tier: "C" }, j).total, 20.3);
});

test("showing up is weighted by responsibility", () => {
  const i = inc([], [rec({ official: "x", type: "P", date: "2026-01-02" })]);
  assert.strictEqual(score({ id: "x", tier: "A" }, i).total, 2);
  assert.strictEqual(score({ id: "x", tier: "B" }, i).total, 2);
  assert.strictEqual(score({ id: "x", tier: "C", reach: "local" }, i).total, 4);
  assert.strictEqual(score({ id: "x", tier: "C", reach: "national" }, i).total, 9.6);
  assert.strictEqual(score({ id: "x", tier: "P" }, i).total, 8);
});

test("action cap and timeliness", () => {
  const kinds = ["formal", "organize", "resource", "outcome"];
  const i = inc([], kinds.map((kind) => rec({ official: "x", type: "A", kind, date: "2026-01-02" })));
  assert.strictEqual(score({ id: "x", tier: "C" }, i).A, 50);
  assert.strictEqual(score({ id: "x", tier: "P" }, i).A, 35);
  const late = inc([], [rec({ official: "x", type: "W", condemn: 4, demand: 2, date: "2026-02-01" })]);
  assert.strictEqual(score({ id: "x", tier: "B" }, late).W, 6);
});

test("aid to the family: 5 for politicians, full for public figures", () => {
  const aid = rec({ official: "x", type: "A", kind: "aid", date: "2026-01-02" });
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], [aid])).A, 5);
  assert.strictEqual(score({ id: "x", tier: "P" }, inc([], [aid])).A, 15);
  // Politicians: every action counts. Public figures: aid and resource share one slot, best two count.
  const res = rec({ official: "x", type: "A", kind: "resource", date: "2026-01-02" });
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], [aid, res])).A, 15 + 5);
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], [aid, res, { ...res }])).A, 15 + 15 + 5);
  assert.strictEqual(score({ id: "x", tier: "P" }, inc([], [aid, res, { ...res }])).A, 30);
});

test("under pressure discounts words and action", () => {
  const i = inc([], [
    rec({ official: "x", type: "W", condemn: 4, demand: 2, date: "2026-01-02", under_pressure: true, pressure_source: "https://example.com" }),
    rec({ official: "x", type: "A", kind: "outcome", date: "2026-01-02", under_pressure: true, pressure_source: "https://example.com" }),
  ]);
  const s = score({ id: "x", tier: "B" }, i);
  assert.strictEqual(s.W, 10);
  assert.strictEqual(s.A, 15);
});

test("all data files are valid", () => {
  const dir = path.join(__dirname, "../data");
  const { incidents } = JSON.parse(fs.readFileSync(path.join(dir, "index.json")));
  for (const id of incidents) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, "incidents", `${id}.json`)));
    const ids = new Set(d.officials.map((o) => o.id));
    assert.strictEqual(ids.size, d.officials.length, `${id}: duplicate person id`);
    for (const r of d.records) {
      assert.ok(ids.has(r.official), `${id}: record for unknown person ${r.official}`);
      assert.ok(/^https?:\/\//.test(r.source || ""), `${id}: record without source`);
      if (r.under_pressure) assert.ok(/^https?:\/\//.test(r.pressure_source || ""), `${id}: under_pressure needs pressure_source`);
    }
    for (const o of d.officials) {
      if (o.photo) assert.ok(o.photo.src && o.photo.license, `${id}/${o.id}: photo needs src and license`);
      S.scoreOfficial(o, d); // throws on bad tier or kind
    }
  }
});

test("showing up: x0.25 for A/B, by reach for C", () => {
  const i = inc([], [rec({ official: "x", type: "P", date: "2026-01-02" })]);
  assert.strictEqual(score({ id: "x", tier: "B" }, i).Px, 2);
  assert.strictEqual(score({ id: "x", tier: "C", reach: "local" }, i).Px, 4);
  assert.strictEqual(score({ id: "x", tier: "C", reach: "elsewhere" }, i).Px, 8);
  assert.strictEqual(score({ id: "x", tier: "C", reach: "national" }, i).Px, 9.6);
});

test("every tier C official in the data has a reach", () => {
  const d = require("../data/incidents/jacky-liang-2026.json");
  for (const o of d.officials.filter((o) => o.tier === "C")) assert.ok(["local", "elsewhere", "national"].includes(o.reach), o.id);
});

test("timeliness: national officials get windows twice as long", () => {
  const i = inc([], [rec({ official: "x", type: "P", date: "2026-01-06" })]); // day 5 when day 0 is 2026-01-01
  assert.strictEqual(score({ id: "x", tier: "C", reach: "elsewhere" }, i).P, 6.4);
  assert.strictEqual(score({ id: "x", tier: "C", reach: "national" }, i).P, 8);
});

test("strong condemnation of the attackers (C4) outranks clear condemnation (C3)", () => {
  const c4 = inc([], [rec({ official: "x", type: "W", condemn: 4, date: "2026-01-02" })]);
  const c3 = inc([], [rec({ official: "x", type: "W", condemn: 3, date: "2026-01-02" })]);
  const o = { id: "x", tier: "B" };
  assert.strictEqual(score(o, c4).W, 12);
  assert.strictEqual(score(o, c3).W, 9);
});

test("a vigil scores little for a politician but full for a public figure", () => {
  const recs = (k) => inc([], [rec({ official: "x", type: "P", kind: k, date: "2026-01-02" })]);
  const pol = { id: "x", tier: "C", reach: "elsewhere" };
  const pub = { id: "x", tier: "P" };
  assert.strictEqual(score(pol, recs("vigil")).P, 2);
  assert.strictEqual(score(pol, recs("family")).P, 8);
  assert.strictEqual(score(pub, recs("vigil")).P, 8);
});

test("politicians: a third statement on the same axis adds nothing", () => {
  const w = (c) => rec({ official: "x", type: "W", condemn: c, date: "2026-01-02" });
  const o = { id: "x", tier: "B" };
  assert.strictEqual(score(o, inc([], [w(3), w(3)])).W, 18);
  assert.strictEqual(score(o, inc([], [w(3), w(3), w(3)])).W, 18);
});

test("public figures: every statement counts", () => {
  const w = (c, date) => rec({ official: "x", type: "W", condemn: c, date });
  const s = score({ id: "x", tier: "P" }, inc([], [w(3, "2026-01-02"), w(3, "2026-01-02"), w(3, "2026-01-02")]));
  assert.strictEqual(s.W, 27);
});

test("politicians: every action counts, up to the cap", () => {
  const a = () => rec({ official: "x", type: "A", kind: "formal", date: "2026-01-02" });
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], [a(), a(), a()])).A, 45);
  assert.strictEqual(score({ id: "x", tier: "C" }, inc([], [a(), a(), a(), a()])).A, 50);
});

test("public figures: every condemnation counts, but only the best two demands", () => {
  const w = () => rec({ official: "x", type: "W", condemn: 3, demand: 2, date: "2026-01-02" });
  const s = score({ id: "x", tier: "P" }, inc([], [w(), w(), w()]));
  assert.strictEqual(s.W, 27 + 16);
});

test("facing the race issue adds 5 once, with timeliness and position weight", () => {
  const w = (extra) => rec({ official: "x", type: "W", condemn: 3, date: "2026-01-02", ...extra });
  const one = inc([], [w({ race_candor: true })]);
  const two = inc([], [w({ race_candor: true }), w({ race_candor: true })]);
  assert.strictEqual(score({ id: "x", tier: "B" }, one).W, 9 + 5);
  assert.strictEqual(score({ id: "x", tier: "B" }, two).W, 9 + 9 + 5);
  assert.strictEqual(score({ id: "x", tier: "P" }, one).Wx, 2 * (9 + 5));
});

test("deflecting costs 10, the same for politicians and public figures", () => {
  const i = inc([], [
    rec({ official: "x", type: "W", condemn: 3, date: "2026-01-02" }),
    rec({ official: "x", type: "D", kind: "deflect", date: "2026-01-03" }),
  ]);
  assert.strictEqual(score({ id: "x", tier: "B" }, i).D, 10);
  assert.strictEqual(score({ id: "x", tier: "P" }, i).D, 10);
});

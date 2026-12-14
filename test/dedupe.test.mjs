import test from "node:test";
import assert from "node:assert";
import { findDuplicate } from "../scripts/dedupe.mjs";

const existing = [
  { official: "trump", type: "A", kind: "outcome", date: "2026-12-06", summary: { en: "Approved visas for the family" } },
  { official: "mamdani", type: "A", kind: "resource", date: "2026-12-08", summary: { en: "NYPD added 100 officers a day to the subway" } },
  { official: "gonzalez", type: "A", kind: "formal", date: "2026-12-07", summary: { en: "The 17-year-old was indicted for murder; prosecutors seek to try him as an adult" } },
  { official: "gu", type: "A", kind: "resource", date: "2026-12-08", summary: { en: "Donated $111,111 to the family's fundraiser" } },
  { official: "mamdani", type: "W", date: "2026-12-02", quote: "The brutal assault on Liang Jie Cai, who was just trying to get home after a long day of work, was horrific and despicable.", summary: { en: "Called the assault horrific and despicable" } },
];

// Drafts from the first collector run (PR #1) that repeat existing records.
const repeats = [
  { official: "trump", type: "A", kind: "resource", date: "2026-12-13", summary: { en: "Approved and secured visas for Liang's family in China to travel to New York City for memorial services." } },
  { official: "trump", type: "A", kind: "formal", date: "2026-12-10", summary: { en: "President Donald Trump approved visas allowing Liang's relatives in China to attend his funeral." } },
  { official: "mamdani", type: "A", kind: "resource", date: "2026-12-13", summary: { en: "Deployed 100 additional police officers into the city's subway system following the attack." } },
  { official: "gonzalez", type: "A", kind: "formal", date: "2026-12-07", summary: { en: "Secured a grand jury murder indictment against the 17-year-old suspect to try him as an adult." } },
  { official: "gu", type: "A", kind: "resource", date: "2026-12-08", summary: { en: "Eileen Gu made a large donation to the GoFundMe campaign supporting Liang's family." } },
  { official: "mamdani", type: "W", date: "2026-12-06", quote: "horrific and despicable", summary: { en: "x" } },
];

// Genuinely new items that must not be flagged.
const fresh = [
  { official: "mamdani", type: "W", date: "2026-12-13", quote: "My job is to ensure that we are pursuing justice to the fullest availability that the law provides us", summary: { en: "x" } },
  { official: "mamdani", type: "A", kind: "organize", date: "2026-12-20", summary: { en: "Launched a citywide anti-hate task force" } },
  { official: "trump", type: "A", kind: "formal", date: "2026-12-20", summary: { en: "Asked Congress for a juvenile crime bill" } },
  { official: "hochul", type: "A", kind: "outcome", date: "2026-12-06", summary: { en: "Approved visas for the family" } },
];

test("drafts repeating an existing record are caught", () => {
  for (const d of repeats) assert.ok(findDuplicate(d, existing), `missed: ${d.official} ${d.summary.en || d.quote}`);
});

test("new items are not flagged as duplicates", () => {
  for (const d of fresh) assert.strictEqual(findDuplicate(d, existing), null, `false match: ${d.official} ${d.summary.en || d.quote}`);
});

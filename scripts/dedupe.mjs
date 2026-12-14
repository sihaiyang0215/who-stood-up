// Duplicate detection for drafted records. Many outlets report the same event, so a draft
// is compared with the person's existing records by wording and date, not only by URL.

const STOP = new Set(("the a an and or of to in on for with by at from as is was were be been his her their its it this that " +
  "he she they them we our us who which into after over about also said says liang jacky jie cai chef subway attack " +
  "new york city nyc brooklyn").split(" "));

export const normQuote = (s) => String(s || "").normalize("NFKC").toLowerCase()
  .replace(/[‘’‛′`´]/g, "'").replace(/[“”‟″«»「」『』]/g, '"')
  .replace(/[–—−]/g, "-").replace(/…/g, "...").replace(/\s+/g, " ").trim();

// Content words, crudely stemmed to their first 5 letters ("donated" ~ "donation").
export function tokens(s) {
  const out = new Set();
  for (const w of normQuote(s).split(/[^\p{L}\p{N}]+/u)) {
    if (!w || STOP.has(w)) continue;
    if (/^\d+$/.test(w)) { if (w.length >= 2) out.add(w); continue; }
    if (w.length < 3) continue;
    out.add(w.slice(0, 5));
  }
  return out;
}

// Overlap coefficient: shared words / words in the shorter text.
export function overlap(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let n = 0; for (const t of A) if (B.has(t)) n++;
  return n / Math.min(A.size, B.size);
}

// A shared figure ("100 officers", "$25,000", "35 stations") is strong evidence of the same event.
const numbers = (s) => new Set((String(s).replace(/(\d),(?=\d{3})/g, "$1").match(/\d+/g) || []).filter((n) => n.length >= 2 && !/^(19|20)\d\d$/.test(n)));
function sharesNumber(a, b) { const B = numbers(b); for (const n of numbers(a)) if (B.has(n)) return true; return false; }

const days = (a, b) => Math.abs((Date.parse(a) - Date.parse(b)) / 86400000);
const textOf = (r) => `${r.summary?.en || ""} ${r.quote || ""}`;

// Returns the existing record that `draft` most likely repeats, or null.
// draft: { official, type, kind, date, quote, summary: { en } }
export function findDuplicate(draft, records) {
  for (const e of records) {
    if (e.official !== draft.official || e.type !== draft.type) continue;
    if (draft.type === "W") {
      const q = normQuote(draft.quote), eq = normQuote(e.quote);
      if (q && eq && (eq.includes(q) || q.includes(eq) || overlap(q, eq) >= 0.6)) return e;
      continue;
    }
    if ((draft.type === "A" || draft.type === "D") && e.kind === draft.kind && draft.date && e.date && days(draft.date, e.date) <= 3) return e;
    if ((draft.type === "A" || draft.type === "D") && e.kind === draft.kind && sharesNumber(textOf(draft), textOf(e))) return e;
    if (overlap(textOf(draft), textOf(e)) >= 0.5) return e;
  }
  return null;
}

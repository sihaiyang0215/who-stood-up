#!/usr/bin/env node
// Daily lead collector. No API keys: uses Google News RSS and the GDELT DOC API.
// GDELT leads carry direct article links (scripts/draft-records.mjs reads them);
// Google News links are redirects, so those leads are left for a person to open.
// For each tracked incident it finds new news items about the case, notes which listed
// people they mention, skips anything already recorded, and appends the rest to
// data/leads/<incident>.json for a human reviewer. It never touches scores or records.
//
// Usage: node scripts/collect-leads.mjs [--days N] [--summary path]
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const DAYS = Number(opt("--days", 3));
const SUMMARY = opt("--summary", null);
const UA = "WhoStoodUp-LeadCollector/1.0 (+https://github.com/who-stood-up/who-stood-up.github.io)";
const today = new Date().toISOString().slice(0, 10);

const readJSON = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) { await sleep(5000 * (i + 1)); continue; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (i === 2) { console.warn(`  ! ${url.slice(0, 90)}… ${e.message}`); return null; }
      await sleep(3000);
    }
  }
  return null;
}

const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)); return m ? decode(m[1]) : ""; };

// Google News RSS: one feed per search term and language edition.
const EDITIONS = [
  { hl: "en-US", gl: "US", ceid: "US:en" },
  { hl: "zh-TW", gl: "US", ceid: "US:zh-Hant" },
  { hl: "zh-CN", gl: "CN", ceid: "CN:zh-Hans" },
];
async function googleNews(term) {
  const out = [];
  for (const ed of EDITIONS) {
    const q = encodeURIComponent(`${term} when:${DAYS}d`);
    const xml = await get(`https://news.google.com/rss/search?q=${q}&hl=${ed.hl}&gl=${ed.gl}&ceid=${ed.ceid}`);
    if (!xml) continue;
    for (const item of xml.split("<item>").slice(1)) {
      out.push({
        title: tag(item, "title"),
        url: tag(item, "link"),
        outlet: tag(item, "source"),
        published: new Date(tag(item, "pubDate") || Date.now()).toISOString().slice(0, 10),
        snippet: tag(item, "description").slice(0, 300),
        via: `google-news:${ed.hl}`,
        query: term,
      });
    }
    await sleep(1000);
  }
  return out;
}

// GDELT DOC 2.0: worldwide news index, free, no key. Latin-script terms only.
async function gdelt(term) {
  if (!/^[\x00-\x7F"]+$/.test(term)) return [];
  await sleep(6000); // GDELT allows one request every 5 seconds
  const q = encodeURIComponent(term);
  const txt = await get(`https://api.gdeltproject.org/api/v2/doc/doc?query=${q}&mode=artlist&format=json&maxrecords=75&timespan=${DAYS}d&sort=datedesc`);
  if (!txt) return [];
  let data; try { data = JSON.parse(txt); } catch { return []; }
  return (data.articles || []).map((a) => ({
    title: a.title,
    url: a.url,
    outlet: a.domain,
    published: a.seendate ? `${a.seendate.slice(0, 4)}-${a.seendate.slice(4, 6)}-${a.seendate.slice(6, 8)}` : today,
    snippet: "",
    via: "gdelt",
    query: term,
  }));
}

// Names to look for: every listed person's name in every language, plus optional aliases.
function nameIndex(inc) {
  return inc.officials.map((o) => {
    const names = new Set();
    const add = (n) => { if (n && n.length >= 3) names.add(n.toLowerCase()); };
    if (typeof o.name === "string") add(o.name); else Object.values(o.name || {}).forEach(add);
    (o.aliases || []).forEach(add);
    return { id: o.id, names: [...names] };
  });
}

const normTitle = (t) => t.toLowerCase().replace(/\s+-\s+[^-]+$/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

async function collect(id) {
  const file = path.join(ROOT, "data/incidents", `${id}.json`);
  const inc = readJSON(file);
  if (!inc.tracking) return null;
  const terms = inc.search_terms || [];
  if (!terms.length) { console.warn(`${id}: no search_terms, skipped`); return null; }

  const leadsFile = path.join(ROOT, "data/leads", `${id}.json`);
  const leads = fs.existsSync(leadsFile) ? readJSON(leadsFile) : [];
  const seenUrls = new Set([...inc.records.map((r) => r.source), ...(inc.sources || []).map((s) => s.url), ...leads.map((l) => l.url)]);
  const seenTitles = new Set(leads.map((l) => normTitle(l.title)));
  const people = nameIndex(inc);

  const found = [];
  for (const term of terms) {
    console.log(`${id}: searching ${term}`);
    found.push(...await googleNews(term), ...await gdelt(term));
  }

  const fresh = [];
  for (const a of found) {
    if (!a.url || !a.title) continue;
    const nt = normTitle(a.title);
    if (seenUrls.has(a.url) || seenTitles.has(nt)) continue;
    seenUrls.add(a.url); seenTitles.add(nt);
    const text = `${a.title} ${a.snippet}`.toLowerCase();
    const mentions = people.filter((p) => p.names.some((n) => text.includes(n))).map((p) => p.id);
    fresh.push({ found: today, ...a, mentions, status: "new" });
  }
  // People-mentioning leads first, then newest.
  fresh.sort((a, b) => (b.mentions.length > 0) - (a.mentions.length > 0) || b.published.localeCompare(a.published));
  if (fresh.length) fs.writeFileSync(leadsFile, JSON.stringify([...leads, ...fresh], null, 1) + "\n");
  console.log(`${id}: ${found.length} items, ${fresh.length} new`);
  return { id, inc, fresh };
}

function markdown(results) {
  const total = results.reduce((s, r) => s + r.fresh.length, 0);
  let md = `## New leads (${today}): ${total}\n\nCollected automatically from Google News and GDELT. These are **leads**, not records: open each one, and add a record to the incident file only if it shows what a listed person (or a new person who should be listed) said or did. Mark handled leads with \`"status": "done"\` or \`"skip"\`.\n`;
  for (const { id, inc, fresh } of results) {
    if (!fresh.length) continue;
    const name = (pid) => { const o = inc.officials.find((x) => x.id === pid); return typeof o.name === "string" ? o.name : o.name.en; };
    md += `\n### ${id}\n\n| Date | Outlet | Title | Mentions |\n|---|---|---|---|\n`;
    for (const l of fresh.slice(0, 80)) {
      const title = l.title.replace(/\|/g, "\\|").slice(0, 140);
      md += `| ${l.published} | ${l.outlet || ""} | [${title}](${l.url}) | ${l.mentions.map(name).join(", ")} |\n`;
    }
    if (fresh.length > 80) md += `\n…and ${fresh.length - 80} more in \`data/leads/${id}.json\`.\n`;
  }
  return { total, md };
}

const { incidents } = readJSON(path.join(ROOT, "data/index.json"));
fs.mkdirSync(path.join(ROOT, "data/leads"), { recursive: true });
const results = [];
for (const id of incidents) { const r = await collect(id); if (r) results.push(r); }
const { total, md } = markdown(results);
if (SUMMARY) fs.writeFileSync(SUMMARY, md);
console.log(`Total new leads: ${total}`);

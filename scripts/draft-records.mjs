#!/usr/bin/env node
// Drafts records from new leads with the Claude API (Anthropic).
//
// For each lead with a direct article link it fetches the article text, asks Claude what
// listed people said or did according to the article, and keeps a draft only if it passes
// strict checks: known person, valid grades, and (for statements) a quote that appears
// word for word in the article. Records are scored as soon as they land (METHODOLOGY §3.2).
//
// Usage: ANTHROPIC_API_KEY=... node scripts/draft-records.mjs [--max N] [--report path]
// CLAUDE_MODEL picks the model (default claude-opus-5-5).
// Testing without a key: --fake reply.json uses that file as Claude's reply for every lead.
import fs from "node:fs";
import path from "node:path";
import { findDuplicate } from "./dedupe.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const MAX = Number(opt("--max", 40));
const REPORT = opt("--report", null);
const FAKE = opt("--fake", null);
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const UA = "Mozilla/5.0 (compatible; WhoStoodUpBot/1.0; +https://github.com/who-stood-up/who-stood-up.github.io)";
const LANGS = ["zh", "en", "es", "fr", "ko", "ja", "vi"];
const today = new Date().toISOString().slice(0, 10);
const readJSON = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

if (!process.env.ANTHROPIC_API_KEY && !FAKE) { console.error("ANTHROPIC_API_KEY is not set."); process.exit(1); }

// ---------- article text ----------
const decodeEntities = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&amp;/g, "&");
const clean = (s) => decodeEntities(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

async function articleText(url) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en,zh;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(20000) });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const html = (await res.text()).replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ");
    const paras = [...html.matchAll(/<p[\s>][\s\S]*?<\/p>/gi)].map((m) => clean(m[0])).filter((p) => p.length > 30);
    let text = paras.join("\n");
    if (text.length < 400) text = clean(html);
    if (text.length < 200) return { error: "no article text" };
    return { text: text.slice(0, 24000), finalUrl: res.url };
  } catch (e) { return { error: e.name === "TimeoutError" ? "timeout" : e.message }; }
}

// ---------- Claude ----------
// The SDK is loaded only for real runs, so --fake works without `npm ci`.
const usage = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
let client, Anthropic;
async function claude({ context, article }) {
  if (FAKE) return readJSON(FAKE);
  if (!client) {
    Anthropic = (await import("@anthropic-ai/sdk")).default;
    client = new Anthropic({ maxRetries: 4 });
  }
  let res;
  try {
    res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "medium" },
      // If the model declines (safety classifier), the API retries on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{
        role: "user",
        content: [
          // Instructions, people, known records and timeline are the same for every article
          // until a record is added, so they are cached between requests.
          { type: "text", text: context, cache_control: { type: "ephemeral" } },
          { type: "text", text: article },
        ],
      }],
    });
  } catch (e) {
    // Rate limit still hit after the SDK's retries: stop and leave the rest for the next run.
    if (e instanceof Anthropic.RateLimitError) throw new Error("QUOTA");
    throw e;
  }
  const u = res.usage;
  usage.input += u.input_tokens || 0; usage.output += u.output_tokens || 0;
  usage.cacheRead += u.cache_read_input_tokens || 0; usage.cacheWrite += u.cache_creation_input_tokens || 0;
  if (res.stop_reason === "refusal") return { items: [], _model: res.model, _error: "model declined" };
  if (res.stop_reason === "max_tokens") return { items: [], _model: res.model, _error: "reply cut off" };
  const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try { return { ...JSON.parse(json), _model: res.model }; } catch { return { items: [], _model: res.model, _error: "unparseable reply" }; }
}

function methodologyRules() {
  const md = fs.readFileSync(path.join(ROOT, "METHODOLOGY.md"), "utf8");
  const a = md.indexOf("### 2.1"), b = md.indexOf("### 2.7");
  return a >= 0 && b > a ? md.slice(a, b) : "";
}

function buildPrompt(inc, lead, text, rules) {
  const people = inc.officials.map((o) => {
    const name = typeof o.name === "string" ? o.name : o.name.en;
    return `${o.id}: ${name} (${o.role}, tier ${o.tier})`;
  }).join("\n");
  const incSummary = typeof inc.summary === "string" ? inc.summary : inc.summary.en;
  const known = inc.records.filter((r) => r.status !== "claim").map((r) =>
    `${r.official} | ${r.type}${r.kind ? " " + r.kind : ""} | ${r.date} | ${r.summary?.en || ""}${r.quote ? ` | "${r.quote.slice(0, 80)}"` : ""}`).join("\n");
  const timeline = (inc.timeline || []).map((e) => `${e.date} | ${e.text?.en || ""}`).join("\n");
  const context = `You extract public responses to a violent incident from one news article, for a non-partisan accountability site. Party never matters.

INCIDENT (${inc.date}): ${incSummary}

LISTED PEOPLE (id: name):
${people}

ALREADY RECORDED (id | type kind | date | summary | quote). Many outlets repeat the same events; do NOT return anything already here, even if this article words it differently or gives a different date:
${known}

SCORING RULES (from the site's methodology):
${rules}

TASK
Find every response to this incident that the article attributes to a specific person or organization: statements, showing up (visits, vigils, rallies), actions (formal steps, organizing, resources, outcomes), or harmful conduct (blaming the victim, downplaying, false claims).
- Only what that person said or did, as reported here. Not the journalist's words, not paraphrases presented as quotes, not other incidents.
- "quote": copy one unbroken passage of the person's words EXACTLY as printed in the article (max 60 words), in the article's language. Never join separate passages and never use "..." or "…" to skip words: choose the single passage that matters most. Empty string if the article has no direct quote of them.
- Statements (type W) need a quote; grade condemn 0–4 and demand 0–2 strictly by the rules above, using only that quote and what the article says they asked for.
- type P: set "light" true for a photo-op without contact with the family or community.
- type A: kind is formal | organize | resource | outcome. Promises are not actions.
- type D: kind is blame | excuse | false_claim. "excuse" = the person never condemns the attack and instead pleads for the attackers, asks sympathy or leniency for them, or explains the attack away; not mourning, not stating the law, not a defense lawyer.
- A reply or quote-post counts as a statement; grade it together with the post it answers.
- If a person not in the list responded and is a politician with a role in this case or a notable public figure, set "person_id" to null and fill "new_person". For an elected official, "role" is the office and "district" is the state and district, e.g. "NY-11" for a U.S. Representative or state legislator, "NYC-43" for a city council member, "NY" for a U.S. Senator; leave "district" empty for anyone else.
- "pressure": true if the article says this person was publicly criticized or pressured by name before responding.
- "summary": one neutral sentence describing what they said or did, no adjectives about the person, in all of: ${LANGS.join(", ")}.
- "date": the day the person said or did it (YYYY-MM-DD), NOT the article's publication date. Work it out from the article ("on Sunday", "last week"); if you cannot, use ${lead.published} and say so in "reason".
- type A kind: "formal" = an official act within their own powers (charges, an order, a formal request or letter, a bill); "resource" = money, staff, patrols or a donation; "organize" = convening a rally, meeting or campaign; "outcome" = a verifiable result that came from their action. One event gets one item with one kind.
- Return each event once per person, even if the article mentions it several times.
- If the article has no such responses, return {"items": []}.

CASE TIMELINE (already recorded):
${timeline}

Also return "case_updates": developments in the legal case that this article reports and the timeline above does not have yet: arrests, charges, court rulings (name the judge and the court when the article does), pleas, custody decisions, and scheduled court dates. One item per event, dated the day it happened or is scheduled (YYYY-MM-DD). "text": one neutral, factual sentence in all of: ${LANGS.join(", ")}. Do not name suspects who are minors. Empty list if none.

Return JSON only, no other text:
{"case_updates":[{"date":"YYYY-MM-DD","text":{${LANGS.map((l) => `"${l}":""`).join(",")}}}],"items":[{"person_id":"id or null","new_person":{"name":"","role":"","district":""} or null,"type":"W|P|A|D","date":"YYYY-MM-DD","quote":"","condemn":0,"demand":0,"light":false,"kind":"","pressure":false,"reason":"one line: why this grade","summary":{${LANGS.map((l) => `"${l}":""`).join(",")}}}]}`;
  const article = `ARTICLE (${lead.outlet || ""}, ${lead.published}): ${lead.title}
${text}`;
  return { context, article };
}

// ---------- validation ----------
const norm = (s) => s.normalize("NFKC").toLowerCase()
  .replace(/[‘’‛′`´]/g, "'").replace(/[“”‟″«»「」『』]/g, '"')
  .replace(/[–—−]/g, "-").replace(/…/g, "...").replace(/\s+/g, " ").trim();
const stripQuotes = (s) => s.replace(/^["'“”‘’「『\s]+|[,，"'“”‘’」』\s]+$/g, "");
const inRange = (d, lo, hi) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= lo && d <= hi;

function validate(item, ids, inc, lead, text) {
  const t = item.type;
  if (!["W", "P", "A", "D"].includes(t)) return "bad type";
  const quote = stripQuotes(String(item.quote || ""));
  const quoteOk = quote.length >= 8 && norm(text).includes(norm(quote));
  if (t === "W") {
    if (!quoteOk) return "quote not found word for word in the article";
    if (/\.\.\.|…/.test(quote)) return "quote shortened with an ellipsis";
    if (![0, 1, 2, 3, 4].includes(item.condemn) || ![0, 1, 2].includes(item.demand)) return "bad grade";
    if (item.condemn === 0 && item.demand === 0) return "statement with no grade";
  }
  if (t === "A" && !["formal", "organize", "resource", "outcome"].includes(item.kind)) return "bad action kind";
  if (t === "D" && !["blame", "excuse", "false_claim"].includes(item.kind)) return "bad deduction kind";
  if (!item.summary || !item.summary.en) return "no summary";
  if (item.person_id && !ids.has(item.person_id)) return `unknown person ${item.person_id}`;
  item._quote = quoteOk ? quote : "";
  item._date = inRange(item.date, inc.date, today) ? item.date : lead.published;
  return null;
}

function toRecord(item, lead, model) {
  const summary = {};
  for (const l of LANGS) summary[l] = String(item.summary[l] || item.summary.en).trim();
  const r = { official: item.person_id, type: item.type, date: item._date, summary, source: lead.url };
  if (item._quote) r.quote = item._quote;
  if (item.type === "W") { r.condemn = item.condemn; if (item.demand) r.demand = item.demand; }
  if (item.type === "P" && item.light) r.light = true;
  if (item.type === "A" || item.type === "D") r.kind = item.kind;
  r.status = "unverified";
  r.collected_by = "auto";
  r.retrieved = today;
  r.review_note = `Drafted by ${model}${item.pressure ? "; article reports public pressure before this response, check under_pressure" : ""}. ${String(item.reason || "").slice(0, 200)}`.trim();
  return r;
}

// ---------- main ----------
const isDirect = (l) => !/^https?:\/\/news\.google\.com\//.test(l.url);
const rules = methodologyRules();
const { incidents } = readJSON(path.join(ROOT, "data/index.json"));
const report = { records: [], people: [], rejected: [], duplicates: [], manual: [], failed: [], updates: [], updatesHeld: [] };
let handled = 0, quotaHit = false;

for (const id of incidents) {
  const incFile = path.join(ROOT, "data/incidents", `${id}.json`);
  const leadsFile = path.join(ROOT, "data/leads", `${id}.json`);
  const inc = readJSON(incFile);
  if (!inc.tracking || !fs.existsSync(leadsFile)) continue;
  const leads = readJSON(leadsFile);
  const ids = new Set(inc.officials.map((o) => o.id));
  const nameOf = (pid) => { const o = inc.officials.find((x) => x.id === pid); return !o ? pid : typeof o.name === "string" ? o.name : o.name.en; };

  // Google News links are JavaScript redirects a script cannot follow: hand those to a person.
  for (const l of leads.filter((l) => l.status === "new" && !isDirect(l))) {
    l.status = "manual"; l.note = "Google News link; open by hand";
    if (l.mentions?.length) report.manual.push({ id, ...l, who: l.mentions.map(nameOf).join(", ") });
  }

  const queue = leads.filter((l) => l.status === "new" && isDirect(l))
    .sort((a, b) => (b.mentions?.length > 0) - (a.mentions?.length > 0) || b.published.localeCompare(a.published));

  for (const lead of queue) {
    if (handled >= MAX || quotaHit) break;
    handled++;
    console.log(`${id}: ${lead.title.slice(0, 80)}`);
    const art = await articleText(lead.url);
    if (art.error) { lead.status = "skip"; lead.note = `could not read article: ${art.error}`; report.failed.push({ id, ...lead }); continue; }
    let reply;
    try { reply = await claude(buildPrompt(inc, lead, art.text, rules)); }
    catch (e) { if (e.message === "QUOTA") { quotaHit = true; handled--; break; } throw e; }
    // Case developments go straight into the timeline unless that date already has an entry
    // (then a person decides whether it is new).
    const later = new Date(Date.parse(today) + 365 * 86400000).toISOString().slice(0, 10);
    for (const u of reply.case_updates || []) {
      if (!inRange(u.date || "", inc.date, later) || !u.text?.en) continue;
      const entry = { date: u.date, text: u.text, sources: [lead.url], drafted: true, ...(u.date > today ? { upcoming: true } : {}) };
      inc.timeline ||= [];
      if (inc.timeline.some((e) => e.date === u.date)) { report.updatesHeld.push({ id, ...entry }); continue; }
      inc.timeline.push(entry);
      inc.timeline.sort((a, b) => a.date.localeCompare(b.date));
      report.updates.push({ id, ...entry });
    }
    const added = [];
    for (const item of reply.items || []) {
      const why = validate(item, ids, inc, lead, art.text);
      const who = item.person_id ? nameOf(item.person_id) || item.person_id : item.new_person?.name || "?";
      if (why) { report.rejected.push({ id, who, type: item.type, why, url: lead.url }); continue; }
      if (!item.person_id) { if (item.new_person?.name) report.people.push({ id, ...item.new_person, type: item.type, quote: item._quote, url: lead.url }); continue; }
      const r = toRecord(item, lead, reply._model);
      const dup = findDuplicate(r, inc.records);
      if (dup) {
        if (dup.source !== r.source) report.duplicates.push({ id, who, type: r.type, kind: r.kind, date: r.date, text: r.quote || r.summary.en, url: r.source, of: `${dup.date} ${dup.summary?.en || ""}` });
        continue;
      }
      inc.records.push(r);
      added.push(r.official);
      report.records.push({ id, who, ...r });
    }
    lead.status = added.length ? "done" : "skip";
    lead.note = added.length ? `records: ${added.join(", ")}` : reply._error || "no attributable response";
  }

  for (const e of inc.timeline || []) if (e.upcoming && e.date <= today) delete e.upcoming;
  inc.last_collected = today;
  fs.writeFileSync(incFile, JSON.stringify(inc, null, 1) + "\n");
  fs.writeFileSync(leadsFile, JSON.stringify(leads, null, 1) + "\n");
}

// ---------- Run report ----------
const esc = (s) => String(s || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
let md = `## Drafted records (${today}): ${report.records.length}\n\n`;
md += `Drafted by ${FAKE ? "a test reply" : MODEL} from news articles and checked by script: known person, valid grades, and every statement's quote appears word for word in the article. These count toward scores right away. To spot-check, open the source, fix the grade if needed, and check \`under_pressure\` where the note says so.\n`;
if (report.records.length) {
  md += `\n| Person | Type | Grade | Date | Quote / summary | Source |\n|---|---|---|---|---|---|\n`;
  for (const r of report.records) {
    const grade = r.type === "W" ? `C${r.condemn} Dm${r.demand || 0}` : r.kind || (r.light ? "light" : "");
    md += `| ${esc(r.who)} | ${r.type} | ${grade} | ${r.date} | ${esc(r.quote ? `“${r.quote}”` : r.summary.en)} | [link](${r.source}) |\n`;
  }
}
if (report.updates.length || report.updatesHeld.length) {
  md += `\n### Case timeline (${report.updates.length} added, ${report.updatesHeld.length} held)\n\nAdded entries are live. Held entries share a date with an existing one: add them by hand if they are new.\n\n| Date | Status | Update | Source |\n|---|---|---|---|\n`;
  for (const u of report.updates) md += `| ${u.date} | added | ${esc(u.text.en)} | [link](${u.sources[0]}) |\n`;
  for (const u of report.updatesHeld) md += `| ${u.date} | held | ${esc(u.text.en)} | [link](${u.sources[0]}) |\n`;
}
if (report.people.length) {
  md += `\n### Responses by people not on the list (${report.people.length})\n\nAdd them by hand if they meet METHODOLOGY §1.\n\n| Name | Role | District | Type | Quote | Source |\n|---|---|---|---|---|---|\n`;
  for (const p of report.people) md += `| ${esc(p.name)} | ${esc(p.role)} | ${esc(p.district)} | ${p.type} | ${esc(p.quote)} | [link](${p.url}) |\n`;
}
if (report.manual.length) {
  md += `\n### Google News leads naming listed people (${report.manual.length}): open by hand\n\n| Date | Names | Title |\n|---|---|---|\n`;
  for (const l of report.manual) md += `| ${l.published} | ${esc(l.who)} | [${esc(l.title.slice(0, 120))}](${l.url}) |\n`;
}
if (report.duplicates.length) {
  md += `\n<details><summary>Skipped as likely repeats of existing records (${report.duplicates.length})</summary>\n\nAdd one by hand only if it is really a separate event.\n\n| Person | Type | Date | Draft | Looks like | Source |\n|---|---|---|---|---|---|\n`;
  for (const x of report.duplicates) md += `| ${esc(x.who)} | ${x.type}${x.kind ? " " + x.kind : ""} | ${x.date} | ${esc(x.text.slice(0, 120))} | ${esc(x.of.slice(0, 100))} | [link](${x.url}) |\n`;
  md += `\n</details>\n`;
}
if (report.rejected.length) {
  md += `\n<details><summary>Drafts rejected by the checks (${report.rejected.length})</summary>\n\n| Person | Type | Reason | Source |\n|---|---|---|---|\n`;
  for (const x of report.rejected) md += `| ${esc(x.who)} | ${x.type} | ${esc(x.why)} | [link](${x.url}) |\n`;
  md += `\n</details>\n`;
}
if (report.failed.length) md += `\n${report.failed.length} article(s) could not be read (paywall or blocked); they are marked \`skip\` in data/leads.\n`;
if (quotaHit) md += `\nThe Claude API rate limit was hit; remaining leads stay \`new\` for the next run.\n`;
if (usage.input + usage.output) md += `\nTokens used: ${usage.input + usage.cacheRead + usage.cacheWrite} input (${usage.cacheRead} from cache), ${usage.output} output.\n`;
if (REPORT) fs.writeFileSync(REPORT, md);
console.log(`Drafted ${report.records.length} records from ${handled} articles; ${report.duplicates.length} likely repeats skipped, ${report.people.length} new people, ${report.rejected.length} rejected, ${report.manual.length} manual.`);

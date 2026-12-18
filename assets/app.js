const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => (n ? String(Math.round(n * 10) / 10) : "–");
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const link = (u, text, cls = "") => `<a class="${cls}" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${text}</a>`;

const state = { inc: null, cat: "politician", party: false, asian: false, other: false, sel: null, guns: null, gunStatus: "c", gunState: "" };

async function load() {
  I18n.init();
  const idx = await (await fetch("data/index.json", { cache: "no-cache" })).json();
  const id = new URLSearchParams(location.search).get("i") || idx.incidents[0];
  state.inc = await (await fetch(`data/incidents/${encodeURIComponent(id)}.json`, { cache: "no-cache" })).json();
  state.sel = new URLSearchParams(location.hash.slice(1)).get("p");
  // The firearm guide is site-wide, not tied to an incident; the page works without it.
  state.guns = await fetch("data/firearms.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  state.gunState = state.guns?.states?.[0]?.id || "";

  document.getElementById("tabs").onclick = (e) => {
    const cat = e.target.dataset?.cat;
    if (!cat) return;
    state.cat = cat; state.asian = e.target.dataset.asian === "1";
    // "Other violent incidents" is ticked by default on the Asian American tab and off on the others; each
    // remembers the reader's own choice.
    const box = document.getElementById("showOther");
    state.other = asianOnly() ? box.dataset.asian !== "0" : box.dataset.user === "1"; box.checked = state.other;
    render(); resetBoxes();
  };
  document.getElementById("showParty").onchange = (e) => { state.party = e.target.checked; render(); };
  document.getElementById("showOther").onchange = (e) => {
    e.target.dataset[asianOnly() ? "asian" : "user"] = e.target.checked ? "1" : "0";
    state.other = e.target.checked; render();
  };
  document.querySelector("#board tbody").onclick = (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (tr) select(tr.dataset.id === state.sel ? null : tr.dataset.id);
  };
  document.querySelector("#board tbody").onkeydown = (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(tr.dataset.id); }
  };
  document.getElementById("scrim").onclick = () => select(null);
  document.getElementById("laws").onclick = (e) => {
    const b = e.target.closest("button[data-who]");
    if (b) select(b.dataset.who);
  };
  const playVideo = (e) => {
    const b = e.target.closest("button[data-yt]");
    if (!b) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true;
    f.title = b.closest(".video").querySelector(".vcap").textContent;
    b.replaceWith(f);
  };
  document.getElementById("incident").onclick = playVideo;
  document.getElementById("similar").onclick = playVideo;
  const guns = document.getElementById("guns");
  guns.onclick = (e) => {
    const b = e.target.closest("button[data-gs]");
    if (b) { state.gunStatus = b.dataset.gs; renderGuns(); }
  };
  guns.onchange = (e) => { if (e.target.id === "gunState") { state.gunState = e.target.value; renderGuns(); } };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.sel) select(null); });
  let resizing;
  window.addEventListener("resize", () => { clearTimeout(resizing); resizing = setTimeout(fitBoxes, 150); });
  render();
  document.fonts?.ready.then(fitBoxes);
}

// Selecting a person opens the side panel; the id goes in the URL hash so the view can be shared.
function select(id) {
  state.sel = id;
  history.replaceState(null, "", id ? `#p=${encodeURIComponent(id)}` : location.pathname + location.search);
  render();
  if (id) document.querySelector("#panel .close")?.focus();
}

// Photo with initials fallback. Missing or broken images never leave a hole.
function initials(name) {
  const n = name.trim();
  if (/[぀-ヿ㐀-鿿가-힯]/.test(n[0])) return n[0];
  return n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}
function avatar(p, size = "sm") {
  const name = I18n.pick(p.name);
  const fb = `<span class="avatar ${size} fallback" aria-hidden="true">${esc(initials(name))}</span>`;
  if (!p.photo?.src) return fb;
  return `<img class="avatar ${size}" src="${esc(p.photo.src)}" alt="${esc(name)}" loading="lazy"
    onerror="this.hidden=true;this.nextElementSibling.hidden=false">`
    + fb.replace('class="avatar', 'hidden class="avatar');
}

// Victim portrait: grayscale photo in a ring with a white chrysanthemum; falls back to the emblem alone.
function memorial(v) {
  const name = I18n.pick(v.name), ph = v.photo || {};
  const flower = "assets/photos/memorial-chrysanthemum.svg";
  const img = ph.src && ph.src !== flower
    ? `<img class="portrait" src="${esc(ph.src)}" alt="${esc(name)}" style="object-position:${esc(ph.position || "50% 35%")}"
        onerror="this.onerror=null;this.src='${esc(ph.fallback || flower)}';this.classList.add('emblem')">
       <img class="flower" src="${flower}" alt="" aria-hidden="true">`
    : `<img class="portrait emblem" src="${flower}" alt="${esc(name)}">`;
  const via = ph.source ? link(ph.source, esc(ph.via || host(ph.source))) : "";
  const credit = ph.src && ph.author
    ? `<figcaption>${esc(I18n.t("photoBy"))}${esc(ph.author)}${via ? `<br>${esc(I18n.t("photoVia"))}${via}` : ""}</figcaption>` : "";
  return `<figure class="memorial">${img}${credit}</figure>`;
}

// Case developments in date order, each with its sources; dates still ahead are marked.
function timeline(list) {
  if (!list?.length) return "";
  const t = (k) => I18n.t(k);
  const li = (e) => `<li class="${e.upcoming ? "upcoming" : ""}">
      <span class="tdate">${esc(e.date)}${e.upcoming ? ` · ${esc(t("upcoming"))}` : ""}</span>
      <span class="ttext">${esc(I18n.pick(e.text))} ${(e.sources || []).map((u) => link(u, esc(host(u)), "src")).join(" ")}</span>
    </li>`;
  // Only the latest entries show; earlier ones fold away so the rankings stay near the top.
  // Dates still ahead always show, after the latest three past entries.
  const past = list.filter((e) => !e.upcoming), ahead = list.filter((e) => e.upcoming);
  const shown = 3, early = past.slice(0, -shown), late = [...past.slice(-shown), ...ahead];
  const more = early.length ? `<details class="tearly"><summary>${esc(t("timelineEarlier").replace("{n}", early.length))}</summary><ol>${early.map(li).join("")}</ol></details>` : "";
  return `<section class="timeline" id="timeline"><h3>${esc(t("timelineTitle"))}</h3>${more}<ol>${late.map(li).join("")}</ol></section>`;
}

// What each judge did in this case: who asked for what, and how the judge ruled. Facts only, not scored.
function judges(j) {
  if (!j?.list?.length) return "";
  const t = (k) => I18n.t(k), pick = (v) => I18n.pick(v);
  const ruling = (r) => `<li>
      <span class="tdate">${esc(r.date)}</span>
      <span class="ttext"><span class="jasked">${esc(t("judgeAsked"))}${esc(pick(r.asked))}</span>
        <span class="jruled">${esc(t("judgeRuled"))}${esc(pick(r.ruled))}</span>
        ${(r.sources || []).map((u) => link(u, esc(host(u)), "src")).join(" ")}</span>
    </li>`;
  const card = (x) => `<article id="${esc(x.id)}">
      <h3>${esc(x.name)}</h3>
      <p class="muted jcourt">${esc(pick(x.court))}${x.note ? ` ${esc(pick(x.note))}` : ""}</p>
      ${x.rulings.length > 2 ? `<details class="tearly"><summary>${esc(t("timelineEarlier").replace("{n}", x.rulings.length - 2))}</summary><ol>${x.rulings.slice(0, -2).map(ruling).join("")}</ol></details>` : ""}
      <ol>${x.rulings.slice(-2).map(ruling).join("")}${x.next ? `<li class="upcoming"><span class="tdate">${esc(x.next)} · ${esc(t("upcoming"))}</span><span class="ttext">${esc(t("judgeNext"))}</span></li>` : ""}</ol>
    </article>`;
  return `<section class="timeline judges" id="judges"><h3>${esc(t("judgesTitle"))}</h3>
    <p class="muted">${esc(t("judgesIntro").replace("{date}", j.checked))}</p>${j.list.map(card).join("")}</section>`;
}

// The side rail: pending laws people can still act on, then friend sites. A narrow column fixed in the
// right margin on wide screens, below the case summary on narrow ones.
function rail(inc) {
  const inner = pendingLaws(inc) + friends(inc.friends);
  return inner ? `<aside class="friends">${inner}</aside>` : "";
}

// Laws still in progress (state "pending"): a short card each, with the letter tool when there is one
// and a jump to the full card under "Related laws".
function pendingLaws(inc) {
  const ls = (inc.laws || []).filter((l) => l.state === "pending");
  if (!ls.length) return "";
  const t = (k) => I18n.t(k), pick = (x) => I18n.pick(x);
  const card = (l) => `<div class="friend plaw">
      <p class="muted plwhere">${esc(pick(l.where))}${l.id ? ` · ${esc(l.id)}` : ""}</p>
      <p class="ftitle">${esc(pick(l.name))}</p>
      <p><span class="lstate pending">${esc(pick(l.status))}</span></p>
      <p class="ftext">${esc(pick(l.summary))}</p>
      <p class="factions">${l.friend && inc.friends?.[0] ? link(inc.friends[0].url, esc(t("lawWrite")), "fgo") : ""}<a href="#${lawAnchor(l)}">${esc(t("railLawDetails"))}</a></p>
    </div>`;
  return `<h3>${esc(t("railLawsTitle"))}</h3><p class="fintro">${esc(t("railLawsIntro"))}</p>${ls.map(card).join("")}`;
}
const lawAnchor = (l) => "law-" + String(l.id || I18n.pick(l.name)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Friend sites: other people's sites that help with this case (letters, fundraisers, vigils).
// Not scored, not run by us; each card says so in its note.
// An entry with "hidden": true is kept in the data (the letter buttons on law cards still use it) but not shown here.
function friends(list) {
  list = (list || []).filter((s) => !s.hidden);
  if (!list.length) return "";
  const pick = (x) => I18n.pick(x);
  const card = (s) => `<div class="friend">
      <p class="ftitle">${esc(pick(s.title))}</p>
      ${(pick(s.tags) || []).length ? `<p class="ftags">${pick(s.tags).map((x) => `<span>${esc(x)}</span>`).join("")}</p>` : ""}
      ${s.text ? `<p class="ftext">${esc(pick(s.text))}</p>` : ""}
      ${s.x_post ? `<details class="xpost"><summary>${esc(I18n.t("xPostShow"))}</summary><blockquote class="twitter-tweet" data-theme="dark" data-dnt="true" data-lang="${esc(I18n.lang)}">${link(s.x_post, esc(I18n.t("xPostOpen")))}</blockquote></details>` : ""}
      <p class="factions">${link(s.url, esc(pick(s.button)), "fgo")}${(s.links || []).map((l) => link(l.url, esc(pick(l.label)))).join("")}</p>
      ${s.note ? `<p class="fnote">${esc(pick(s.note)).replace("{by}", s.by_url ? link(s.by_url, esc(pick(s.by))) : esc(pick(s.by)))}</p>` : ""}
    </div>`;
  return `<h3>${esc(I18n.t("friendsTitle"))}</h3>${list.map(card).join("")}`;
}

// X posts sit folded; opening one turns its placeholder into the embedded post with X's own script
// (loaded on first open only, do-not-track on). If X is blocked, the placeholder stays a plain link.
document.addEventListener("toggle", (e) => { if (e.target.matches?.("details.xpost") && e.target.open) loadXPosts(); }, true);
function loadXPosts() {
  if (!document.querySelector("details.xpost[open] blockquote.twitter-tweet")) return;
  if (window.twttr?.widgets) { window.twttr.widgets.load(document.getElementById("incident")); return; }
  if (document.getElementById("x-widgets")) return;
  const s = document.createElement("script");
  s.id = "x-widgets"; s.async = true; s.src = "https://platform.twitter.com/widgets.js";
  document.head.appendChild(s);
}

// Videos under the summary, folded, behind a warning. YouTube embeds load only on click (privacy-enhanced
// domain); anything else is a link. No video file is stored here.
function videos(list, label) {
  if (!list?.length) return "";
  const t = (k) => I18n.t(k);
  const item = (v) => {
    const cap = `<p class="vcap">${v.title ? esc(I18n.pick(v.title)) + " " : ""}<span class="muted">${v.title ? "· " : ""}${esc(v.by)} · ${esc(v.date)}</span></p>`;
    if (v.youtube) {
      const id = encodeURIComponent(v.youtube);
      // A YouTube-style poster: the video's thumbnail (loaded only once the fold is open) with a play button.
      return `<div class="video">${cap}<button class="vload" data-yt="${esc(id)}" aria-label="${esc(t("videoPlay"))}"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy"><span class="vplay" aria-hidden="true"></span></button>
        ${v.source ? `<p class="muted">${link(v.source, esc(t("videoReport")))}</p>` : ""}</div>`;
    }
    return `<div class="video">${cap}<p>${link(v.url, esc(t("videoOpen")))}${v.source ? ` · ${link(v.source, esc(t("videoReport")))}` : ""}</p></div>`;
  };
  return `<details class="videos"><summary>${esc(label || t("videosTitle"))}</summary>
    <p class="warn">${esc(t("videoWarn"))}</p>${list.map(item).join("")}</details>`;
}

// First public statement (date) and number of statements, shown under the name.
function statementLine(o) {
  const w = state.inc.records.filter((r) => r.official === o.id && r.type === "W" && r.status !== "claim" && r.status !== "excluded")
    .map((r) => r.date).sort();
  const acts = state.inc.records.filter((r) => r.official === o.id && r.type === "A" && r.status !== "claim" && r.status !== "excluded").length;
  const text = (w.length
    ? `${I18n.t("firstSaid")} ${w[0].slice(5)} (${I18n.t("daysAfter").replace("{n}", Math.round((new Date(w[0]) - new Date(state.inc.date)) / 86400000))}) · ${I18n.t("statements").replace("{n}", w.length)}`
    : I18n.t("noStatement")) + (acts ? ` · ${I18n.t("actionsN").replace("{n}", acts)}` : "");
  return `<span class="said">${esc(text)}</span>`;
}

// The Asian American politicians tab: politicians whose heritage is set.
const asianOnly = () => state.asian && state.cat === "politician";

// Under each person, when "other violent incidents" is ticked: what they said on other violent incidents (Floyd, Taylor, Nichols, ...)
// (George Floyd, Breonna Taylor, Tyre Nichols and others). On the Asian American tab, also the source for their heritage.
function floydLine(o) {
  const t = (k) => I18n.t(k);
  const f = o.floyd;
  const one = (f) => `${esc(t("floyd2020"))}${esc(f.date)} · ${esc(I18n.pick(f.text))}${f.quote ? `: <q>${esc(f.quote)}</q>${quoteTr(f.quote_tr) ? ` (${quoteTr(f.quote_tr)})` : ""}` : ""} ${link(f.source, esc(host(f.source)), "src")}${f.more ? " " + link(f.more, esc(host(f.more)), "src") : ""}`;
  const said = state.other && f ? one(f) : "";
  // Further statements on other violent incidents (floyd_more), each on its own line.
  const extra = state.other && f ? (o.floyd_more || []).map((x) => `<br><span class="said then">${one(x)}</span>`).join("") : "";
  const more = extra + (asianOnly() && state.other ? otherLines(o) : "");
  const her = asianOnly() && o.heritage?.source ? link(o.heritage.source, esc(t("heritageSrc")), "src") : "";
  if (!said && !her && !more) return "";
  return `<br><span class="said then">${said}${said && her ? " · " : ""}${her}</span>${more}`;
}

// On the Asian American tab: what each person said after other violent incidents listed in other_incidents.
// Only statements found are shown.
function otherLines(o) {
  return (state.inc.other_incidents || []).filter((x) => o.reactions?.[x.id]).map((x) => {
    const r = o.reactions[x.id];
    return `<br><span class="said then">${esc(I18n.pick(x.name))}${I18n.lang === "zh" || I18n.lang === "ja" ? "：" : ": "}${esc(r.date)} · ${esc(I18n.pick(r.text))}${r.quote ? `: <q>${esc(r.quote)}</q>${quoteTr(r.quote_tr) ? ` (${quoteTr(r.quote_tr)})` : ""}` : ""} ${link(r.source, esc(host(r.source)), "src")}</span>`;
  }).join("");
}

// Condemnation label on a statement. A condemn-1 statement that makes a demand shows only its demand.
function condemnTag(x, t) {
  if (x.type !== "W" || !x.condemn) return "";
  if (x.platitude) return `<span class="grade platitude">${esc(t("platitude"))}</span>`;
  if (x.condemn === 1 && x.demand) return "";
  return `<span class="grade c${x.condemn}">${esc(t("condemn")[x.condemn])}</span>`;
}

// Party label with a colored dot: red for Republicans, blue for Democrats.
// A quote in its original words, then the translation for the chosen language when there is one.
const quoteTr = (tr) => (tr && tr[I18n.lang] ? `<span class="qtr">${esc(tr[I18n.lang])}</span>` : "");
const partyTag = (p) => `<span class="party p-${esc(p)}">${esc(I18n.t("party")[p] || p)}</span>`;

function renderStatic() {
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = I18n.t(el.dataset.i18n); });
  document.title = I18n.lang === "en" ? "Who Stood Up" : `${I18n.t("siteName")} · Who Stood Up`;
  document.querySelector(".brand").hidden = I18n.lang === "en";
  document.getElementById("methodList").innerHTML = I18n.t("method").map((m) => `<li>${m}</li>`).join("");
  document.getElementById("langs").innerHTML = Object.entries(LANGS).map(([k, v]) =>
    `<button data-lang="${k}" aria-pressed="${k === I18n.lang}">${v}</button>`).join("");
  document.getElementById("langs").onclick = (e) => {
    if (e.target.dataset.lang) { I18n.set(e.target.dataset.lang); render(); }
  };
  document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.cat === state.cat && (b.dataset.asian === "1") === state.asian));
}

const claims = (o) => state.inc.records.filter((r) => r.official === o.id && r.status === "claim").length;
const unscored = (x) => x.status === "claim" || x.status === "excluded";
const scoreOf = (o) => Score.scoreOfficial(o, state.inc);

function render() {
  renderStatic();
  const inc = state.inc;
  const t = (k) => I18n.t(k);

  document.getElementById("incident").innerHTML = `
    ${inc.example ? `<p class="warn">⚠️ ${esc(t("exampleBanner"))}</p>` : ""}
    <p class="note">${esc(t("notice"))}</p>
    <div class="victim">
      ${inc.victim ? memorial(inc.victim) : ""}
      <div class="incmain">
        <p class="in-memory">${esc(t("inMemory"))}</p>
        <h2>${esc(I18n.pick(inc.title))}</h2>
        <p class="muted">${esc(inc.date)} · ${esc(I18n.pick(inc.location))}</p>
        <p>${esc(I18n.pick(inc.summary))}</p>
        ${timeline(inc.timeline)}
        ${judges(inc.judges)}
        ${videos(inc.videos)}
        ${inc.sources?.length ? `<details><summary>${esc(t("incidentSources"))}</summary><ul>${inc.sources.map((x) =>
          `<li>${link(x.url, esc(x.outlet))} <span class="muted">${esc(x.date)}</span></li>`).join("")}</ul></details>` : ""}
      </div>
      ${rail(inc)}
    </div>`;
  loadXPosts();

  const rows = inc.officials
    .map((o) => ({ o, s: scoreOf(o), cat: Score.category(o) }))
    .filter((r) => r.cat === state.cat)
    .filter((r) => !asianOnly() || r.o.heritage?.group === "asian")
    .sort((a, b) => (b.s.checked - a.s.checked) || (b.s.total - a.s.total));
  const an = document.getElementById("asianNote");
  an.textContent = [asianOnly() ? t("asianNote") : "", asianOnly() && state.other ? t("asianOtherNote") : "", state.other ? t("blmNote").replace("{date}", inc.floyd_checked || "") : ""].filter(Boolean).join(" ");
  an.hidden = !an.textContent;

  document.querySelector("#board tbody").innerHTML = rows.map(({ o, s, cat }, i) => {
    const party = state.party && o.party ? partyTag(o.party) : "";
    const ded = s.D + s.silence;
    return `
      <tr data-id="${esc(o.id)}" tabindex="0" class="row ${state.sel === o.id ? "open" : ""}">
        <td class="rank">${s.checked ? i + 1 : ""}</td>
        <td class="who">${avatar(o)}<span class="who-text"><span class="name">${esc(I18n.pick(o.name))}</span>${party}${statementLine(o)}${floydLine(o)}</span></td>
        <td>${esc(I18n.role(o.role, o.district))}<br><span class="tag ${cat}">${esc(t("tier")[o.tier])}</span></td>
        <td class="num">${fmt(s.Wx + s.S)}</td><td class="num">${fmt(s.Px)}</td><td class="num">${fmt(s.A)}</td>
        <td class="num">${ded ? "−" + fmt(ded) : "–"}</td>
        <td class="num total">${s.checked ? s.total.toFixed(1).replace("-", "−") : "—"}${claims(o) ? `<br><span class="status">+${claims(o)} ${esc(t("status").claim)}</span>` : ""}</td>
      </tr>`;
  }).join("");

  renderPanel();
  renderNotYet();
  fitBoxes();

  const people = [inc.victim, ...inc.officials, ...(inc.not_yet?.people || [])].filter((p) => p?.photo?.src);
  document.querySelector(".credits").hidden = people.length === 0;
  // Folded to save space; the heading stays visible and one click opens every author and license.
  document.getElementById("creditsShow").textContent = t("creditsShow").replace("{n}", people.length);
  document.getElementById("credits").innerHTML = people.map((p) => {
    const ph = p.photo;
    const src = ph.source ? link(ph.source, esc(ph.author || ph.source)) : esc(ph.author || "");
    return `<li>${esc(I18n.pick(p.name))}: ${src}${ph.license ? ` · ${esc(ph.license)}` : ""}</li>`;
  }).join("");

  renderLaws();
  renderSimilar();
  renderGuns();
  renderToc();
}

// Related laws: bills, executive orders and existing laws tied to the case, in two groups.
// Facts only, not scored. "Who mentioned it" is found by matching each law's `match` phrases
// in the records' English summary and quote, so it stays in step with the records.
function renderLaws() {
  const el = document.getElementById("laws");
  const laws = state.inc.laws || [];
  el.hidden = !laws.length;
  if (!laws.length) return;
  const t = (k) => I18n.t(k), pick = (x) => I18n.pick(x);
  const byId = (id) => state.inc.officials.find((o) => o.id === id);
  // A person: a button that opens their panel when they are in the ranking, plain text otherwise.
  const who = (id, name) => {
    const o = id && byId(id);
    if (!o) return esc(name);
    const party = state.party && o.party ? " " + partyTag(o.party) : "";
    return `<button class="who" data-who="${esc(o.id)}">${esc(pick(o.name))}</button>${party}`;
  };
  const roles = { sponsor_assembly: "lawSponsorAssembly", sponsor_senate: "lawSponsorSenate", cosponsors: "lawCosponsors", signer: "lawSigner" };
  const person = (p) => {
    const names = p.names ? p.names.map((n) => esc(n)).join(", ") + (p.more ? ` ${esc(t("lawMore"))}` : "") : who(p.official, p.name);
    return `<tr><th>${esc(t(roles[p.role]))}</th><td>${names}</td></tr>`;
  };
  const mentions = (l) => {
    const hit = (r) => (l.match || []).some((m) => `${r.summary?.en || ""} ${r.quote || ""}`.toLowerCase().includes(m.toLowerCase()));
    const rs = state.inc.records.filter((r) => r.status !== "claim" && r.status !== "excluded" && hit(r))
      .sort((x, y) => x.date.localeCompare(y.date));
    if (!rs.length) return "";
    return `<tr><th>${esc(t("lawMentions"))}</th><td><ul>${rs.map((r) =>
      `<li>${who(r.official, r.official)} <span class="muted">${esc(r.date.slice(5))}</span> · ${esc(pick(r.summary))}</li>`).join("")}</ul></td></tr>`;
  };
  const card = (l) => `<article class="law" id="${lawAnchor(l)}">
      <p class="lhead"><span class="muted">${esc(pick(l.where))}${l.id ? ` · ${esc(l.id)}` : ""}</span>
        <span class="lstate ${l.state === "pending" ? "pending" : ""}">${esc(pick(l.status))}</span></p>
      <h3>${esc(pick(l.name))}</h3>
      <p class="lsum">${esc(pick(l.summary))}</p>
      <p class="lrel"><span class="muted">${esc(t("lawRelation"))}</span>${esc(pick(l.relation))}${l.relation_source ? " " + link(l.relation_source, esc(host(l.relation_source)), "src") : ""}</p>
      <table class="lpeople">${(l.people || []).map(person).join("")}${mentions(l)}</table>
      <p class="llinks">${l.friend && state.inc.friends?.[0] ? link(state.inc.friends[0].url, esc(t("lawWrite")), "fgo") : ""}${(l.links || []).map((x) => link(x.url, esc(pick(x.label)))).join("")}</p>
    </article>`;
  const group = (g, title) => {
    const ls = laws.filter((l) => l.group === g);
    return ls.length ? `<h3 class="lgroup">${esc(t(title))} · ${ls.length}</h3>${ls.map(card).join("")}` : "";
  };
  const checked = laws.map((l) => l.checked).filter(Boolean).sort().pop() || "";
  el.innerHTML = `<h2>${esc(t("lawsTitle"))}</h2><p class="muted">${esc(t("lawsIntro").replace("{date}", checked))}</p>
    ${group("new", "lawsNew")}${group("existing", "lawsExisting")}`;
}

// Other attacks on Asian people in or at a subway station, newest first: facts and a news video, not scored.
function renderSimilar() {
  const el = document.getElementById("similar");
  const list = [...(state.inc.similar_attacks || [])].sort((x, y) => y.date.localeCompare(x.date));
  el.hidden = !list.length;
  if (!list.length) return;
  const t = (k) => I18n.t(k), pick = (x) => I18n.pick(x);
  // Only hate crime charges and convictions get a label; "none", "investigated" and "unknown" show nothing.
  const hate = { convicted: "hateConvicted", charged: "hateCharged" };
  const card = (x) => `<article class="sim" id="sim-${esc(x.id)}">
      <p class="lhead"><span class="muted">${esc(x.date_text || x.date)} · ${esc(pick(x.place))}</span>
        ${hate[x.hate] ? `<span class="lstate pending">${esc(t(hate[x.hate]))}</span>` : ""}</p>
      <h3>${esc(pick(x.title))}</h3>
      <p class="lsum">${esc(pick(x.text))}</p>
      <p class="llinks"><span class="muted">${esc(t("similarSources"))}</span>${(x.sources || []).map((s) => link(s.url, esc(s.outlet))).join("")}</p>
      ${x.video ? videos([x.video], t("similarVideo")) : ""}
    </article>`;
  el.innerHTML = `<h2>${esc(t("similarTitle"))}</h2><p class="muted">${esc(t("similarIntro").replace("{date}", state.inc.similar_checked || ""))}</p>
    ${list.map(card).join("")}`;
}

// Legal firearm guide: federal law first, then one state at a time, with a warning for nonimmigrant visas.
// Legal text exists in English and Chinese only; other languages show the English text.
function renderGuns() {
  const el = document.getElementById("guns");
  const g = state.guns;
  el.hidden = !g?.federal;
  if (el.hidden) return;
  const t = (k) => I18n.t(k), pick = (x) => I18n.pick(x);
  const field = (k, v) => (pick(v) ? `<div><p class="gk">${esc(t("gunF")[k] || k)}</p><p>${esc(pick(v))}</p></div>` : "");
  const sources = (list) => `<p class="llinks"><span class="muted">${esc(t("similarSources"))}</span>${(list || []).map((s) => link(s.url, esc(s.label))).join("")}</p>`;
  const f = g.federal;
  const visa = state.gunStatus === "h" || state.gunStatus === "f";
  const st = g.states.find((x) => x.id === state.gunState) || g.states[0];
  const statuses = ["c", "g", "h", "f"].map((k) =>
    `<button type="button" data-gs="${k}" aria-pressed="${state.gunStatus === k}">${esc(t("gunStatuses")[k])}</button>`).join("");
  const options = g.states.map((x) => `<option value="${esc(x.id)}"${x.id === st.id ? " selected" : ""}>${esc(pick(x.name))}</option>`).join("")
    + `<option disabled>${esc(t("gunMore"))}</option>`;
  el.innerHTML = `<h2>${esc(t("gunTitle"))}</h2>
    <p class="muted">${esc(t("gunIntro").replace("{date}", g.checked || ""))}${I18n.lang === "zh" || I18n.lang === "en" ? "" : " " + esc(t("gunEnOnly"))}</p>
    <article class="sim gcard">
      <p class="lhead"><b>${esc(t("gunFederal"))}</b><span class="lstate">${esc(t("gunAllUS"))}</span></p>
      <div class="ggrid">${["who", "age", "process", "prohibited"].map((k) => field(k, f[k])).join("")}</div>
      ${visa ? "" : `<div class="ggrid">${field("visa", f.visa)}${field("travel", f.travel)}</div>`}
      ${sources(f.sources)}
    </article>
    <div class="gpick">
      <span class="tabs gstatus" role="group" aria-label="${esc(t("gunStatus"))}">${statuses}</span>
      <label class="muted" for="gunState">${esc(t("gunState"))}</label><select id="gunState">${options}</select>
    </div>
    ${visa ? `<div class="gbad"><b>${esc(t("gunVisaTitle"))}</b><br>${esc(pick(f.visa))}</div>` : ""}
    <article class="sim gcard${visa ? " gdim" : ""}">
      <p class="lhead"><b>${esc(pick(st.name))}</b><span class="lstate${st.level === "strict" ? " pending" : ""}">${esc(t("gunLevel")[st.level] || "")}</span></p>
      ${pick(st.highlight) ? `<p class="lrel">${esc(pick(st.highlight))}</p>` : ""}
      ${state.gunStatus !== "c" && pick(st.status) ? `<p class="lrel">${esc(pick(st.status))}</p>` : ""}
      <div class="ggrid">${["handgun", "long_gun", "carry", "weapons", "places"].map((k) => field(k, st[k])).join("")}</div>
      ${sources(st.sources)}
    </article>
    <p class="muted gnote">${esc(t("gunNote"))}</p>`;
}

// Section index: fixed on the left on wide screens, a sticky strip on top on narrow ones.
let tocScroll = () => {};
let tocPinned = null;
for (const ev of ["wheel", "touchmove", "keydown", "mousedown"]) {
  addEventListener(ev, (e) => { if (!e.target.closest?.("#toc")) tocPinned = null; }, { passive: true });
}
const tocOpen = new Set();
function renderToc() {
  const t = (k) => I18n.t(k);
  const items = [
    ["incident", t("navIncident")], ["timeline", t("timelineTitle")], ["judges", t("judgesTitle")], ["ranking", t("navRanking")],
    ["notyet", t("notYetTitle")], ["method", t("methodTitle")], ["laws", t("lawsTitle")], ["similar", t("similarTitle")], ["guns", t("gunTitle")], ["contact", t("contactTitle")], ["photo-credits", t("creditsTitle")],
  ].filter(([id]) => { const el = document.getElementById(id); return el && !el.hidden; });
  // Sections made of several cards list each card underneath, folded until the reader opens them.
  const subs = (id) => [...document.querySelectorAll(`#${id} > article[id]`)].map((a) => [a.id, a.querySelector("h3")?.textContent || a.id]);
  const nav = document.getElementById("toc");
  nav.setAttribute("aria-label", t("navTitle"));
  nav.innerHTML = `<p class="toc-title">${esc(t("navTitle"))}</p><ul>${items.map(([id, label]) => {
    const kids = subs(id);
    if (kids.length < 2) return `<li><a href="#${id}" data-id="${id}">${esc(label)}</a></li>`;
    const open = tocOpen.has(id);
    return `<li class="has-sub"><span class="toc-row"><button type="button" class="tsub" data-sub="${id}" aria-expanded="${open}" aria-controls="toc-${id}" aria-label="${esc(label)} (${kids.length})"></button><a href="#${id}" data-id="${id}">${esc(label)}</a><span class="tcount" data-sub="${id}" aria-hidden="true">${kids.length}</span></span>
      <ul class="sub" id="toc-${id}"${open ? "" : " hidden"}>${kids.map(([k, l]) => `<li><a href="#${k}" data-id="${k}" data-parent="${id}">${esc(l)}</a></li>`).join("")}</ul></li>`;
  }).join("")}</ul>`;
  nav.onclick = (e) => {
    const link = e.target.closest("a[data-id]");
    // A clicked entry stays current while the page scrolls to it; the reader's own scrolling releases it.
    if (link) { tocPinned = link.dataset.id; mark(tocPinned); return; }
    const hit = e.target.closest("[data-sub]");
    if (!hit) return;
    const id = hit.dataset.sub, b = nav.querySelector(`button[data-sub="${id}"]`), open = b.getAttribute("aria-expanded") !== "true";
    open ? tocOpen.add(id) : tocOpen.delete(id);
    b.setAttribute("aria-expanded", open);
    document.getElementById(`toc-${id}`).hidden = !open;
  };
  const mark = (id) => {
    const parent = nav.querySelector(`a[data-id="${id}"]`)?.dataset.parent;
    nav.querySelectorAll("a").forEach((a) => a.classList.toggle("on", a.dataset.id === id || a.dataset.id === parent));
  };
  // The current entry is the last section or card whose top has passed the upper 30% of the window;
  // cards come after their section, so a card wins over the section around it.
  const targets = [...nav.querySelectorAll("a[data-id]")].map((a) => document.getElementById(a.dataset.id)).filter(Boolean);
  const update = () => {
    if (tocPinned) return mark(tocPinned);
    const line = innerHeight * 0.3;
    const cur = targets.filter((el) => el.getBoundingClientRect().top <= line).pop();
    if (cur) mark(cur.id);
  };
  removeEventListener("scroll", tocScroll);
  tocScroll = () => requestAnimationFrame(update);
  addEventListener("scroll", tocScroll, { passive: true });
  update();
}

// Long lists show their first VISIBLE entries and scroll inside their box; the table header stays in view.
const VISIBLE = 15;
function fitBox(box, items, more) {
  box.style.maxHeight = "";
  const over = items.length > VISIBLE;
  more.hidden = !over;
  if (!over) return;
  const top = items[VISIBLE].getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
  // Never taller than most of the screen, so the box's own bottom edge stays reachable.
  box.style.maxHeight = `${Math.ceil(Math.min(top, window.innerHeight * 0.85))}px`;
  more.textContent = I18n.t("scrollMore").replace("{n}", items.length);
}
function fitBoxes() {
  fitBox(document.getElementById("boardBox"), document.querySelectorAll("#board tbody tr"), document.getElementById("boardMore"));
  if (!document.getElementById("notyet").hidden) {
    fitBox(document.getElementById("notYetBox"), document.querySelectorAll("#notYetBox li"), document.getElementById("notYetMore"));
  }
}
function resetBoxes() {
  for (const id of ["boardBox", "notYetBox"]) document.getElementById(id).scrollTop = 0;
}

// People who spoke out after other serious violence and have not responded to this one. Not scored.
function renderNotYet() {
  const ny = state.inc.not_yet;
  const t = (k) => I18n.t(k);
  // Most X followers first; people with no X account last, by name.
  const people = (ny?.people || []).filter((p) => p.category === state.cat && (!asianOnly() || p.heritage?.group === "asian"))
    .sort((a, b) => (b.x?.followers ?? -1) - (a.x?.followers ?? -1) || I18n.pick(a.name).localeCompare(I18n.pick(b.name)));
  const sec = document.getElementById("notyet");
  sec.hidden = people.length === 0;
  if (!people.length) return;
  document.getElementById("notYetIntro").textContent = t("notYetIntro").replace("{date}", ny.checked);
  document.getElementById("notYetOrder").textContent = t("notYetOrder").replace("{date}", ny.followers_checked || ny.checked);
  sec.querySelector("ul").innerHTML = people.map((p) => `
    <li>${avatar(p)}<div class="ny-text">
      <span class="name">${esc(I18n.pick(p.name))}</span>${p.party ? " " + partyTag(p.party) : ""}
      <span class="muted"> · ${esc(I18n.role(p.role, p.district))}</span>${asianOnly() && p.heritage?.source ? " " + link(p.heritage.source, esc(t("heritageSrc")), "src") : ""}<br>
      ${p.floyd ? `<span class="said then">${esc(t("floydSaid"))}${esc(p.floyd.date)} · ${esc(I18n.pick(p.floyd.text))}${p.floyd.quote ? `: <q>${esc(p.floyd.quote)}</q>${quoteTr(p.floyd.quote_tr) ? ` (${quoteTr(p.floyd.quote_tr)})` : ""}` : ""}
        ${link(p.floyd.source, esc(host(p.floyd.source)), "src")}${p.floyd.more ? " " + link(p.floyd.more, esc(host(p.floyd.more)), "src") : ""}</span><br>` : ""}
      ${p.prior ? `<span class="said then">${esc(t("priorSaid"))}${esc(p.prior.date)} · ${link(p.prior.source, esc(I18n.pick(p.prior.event)))}</span><br>` : ""}
      <span class="said now">${esc(t("nowSaid")).replace("{date}", esc(ny.checked))}</span>
      ${p.silence_reported ? ` · <span class="said">${link(p.silence_reported, esc(t("silenceReported")))}</span>` : ""}
    </div></li>`).join("");
}

// Side panel: everything recorded about one person, quotes first, every item linked to its source.
function renderPanel() {
  const panel = document.getElementById("panel");
  const o = state.inc.officials.find((x) => x.id === state.sel);
  document.body.classList.toggle("panel-open", !!o);
  panel.hidden = !o;
  document.getElementById("scrim").hidden = !o;
  if (!o) { panel.innerHTML = ""; return; }

  const t = (k) => I18n.t(k);
  const s = scoreOf(o);
  const typeLabel = { W: t("colW"), P: t("colP"), A: t("colA"), D: t("colD") };
  const recs = state.inc.records.filter((x) => x.official === o.id).sort((a, b) => a.date.localeCompare(b.date));
  const party = state.party && o.party ? ` · ${partyTag(o.party)}` : "";
  const stat = (label, v, neg) => `<div><span class="muted">${esc(label)}</span><b>${v ? (neg ? "−" : "") + fmt(v) : "–"}</b></div>`;

  // How each record was counted: "Condemnation 12 × timeliness 1 = 12 · counted".
  const c = t("calc");
  const num = (n) => String(Math.round(n * 100) / 100);
  const factors = (it) => ` × ${esc(c.time)} ${num(it.t)}${it.p !== 1 ? ` × ${esc(c.pressure)} ${num(it.p)}` : ""}`;
  const part = (label, base, it, v, used) =>
    `${esc(label)} ${num(base)}${factors(it)} = ${num(v)} · <span class="${used ? "used" : "unused"}">${esc(used ? c.used : c.unused)}</span>`;
  const calcLine = (x) => {
    if (unscored(x)) return `<p class="calc">${esc(c.none)}</p>`;
    const it = s.items.get(x);
    if (!it) return "";
    let parts = [];
    if (x.type === "W") {
      parts.push(part(c.condemn, it.c.base, it, it.c.v, it.c.used));
      if (it.d) parts.push(part(c.demand, it.d.base, it, it.d.v, it.d.used));
      if (it.race) parts.push(part(c.race, it.race.base, it, it.race.v, it.race.used));
    } else if (x.type === "P") parts.push(`${esc(c.show)} ${num(it.base)}${factors(it)} = ${num(it.v)}`);
    else if (x.type === "A") parts.push(part(c.action, it.base, it, it.v, it.used));
    else if (x.type === "D") parts.push(`${esc(c.deduct)} ${num(it.v).replace("-", "−")}`);
    return `<p class="calc">${parts.join("<br>")}</p>`;
  };
  // The column formulas, as they enter the total.
  const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const mult = (m) => (m !== 1 ? ` × ${num(m)}` : "");
  const sums = [];
  if (s.W || s.S) sums.push(`${esc(fill(c.sumW, { c: num(s.Wbest.c), d: num(s.Wbest.d) }))}${s.race ? ` + ${esc(c.race)} ${num(s.race)}` : ""} = ${num(s.W)}${s.r !== 1 || s.S ? `${mult(s.r)}${s.S ? ` + ${esc(c.sustained)} ${num(s.S)}` : ""} = ${num(s.Wx + s.S)}` : ""}`);
  if (s.Praw) sums.push(`${esc(fill(c.sumP, { p: num(s.Praw) }))}${s.Praw > s.P ? ` → ${esc(fill(c.cap, { n: num(s.P) }))}` : ""}${s.pMult !== 1 ? `${mult(s.pMult)} = ${num(s.Px)}` : ""}`);
  if (s.Araw) sums.push(`${esc(c.sumA)} = ${num(s.Araw)}${s.Araw > s.A ? ` → ${esc(fill(c.cap, { n: num(s.A) }))}` : ""}`);
  if (s.D) sums.push(`${esc(c.deduct)} −${num(s.D)}`);
  if (s.silence) sums.push(`${esc(c.silence)} −${num(s.silence)}`);

  const items = recs.map((x) => `
    <li class="rec ${unscored(x) ? "pending" : ""} t${x.type}">
      <div class="rec-head">
        <span class="muted">${esc(x.date)}</span>
        <b>${esc(typeLabel[x.type] || x.type)}</b>
        ${condemnTag(x, t)}
        ${x.type === "W" && x.demand ? `<span class="grade">${esc(t("demand")[x.demand])}</span>` : ""}
        ${!unscored(x) ? "" : `<span class="status">${esc(t("status")[x.status] || x.status)}</span>`}
        ${x.under_pressure ? link(x.pressure_source, esc(t("pressure")), "pressure") : ""}
      </div>
      ${x.quote ? `<blockquote>${esc(x.quote)}${quoteTr(x.quote_tr)}</blockquote>` : ""}
      <p>${esc(I18n.pick(x.summary))}</p>
      ${calcLine(x)}
      <p class="src">${link(x.source, `${esc(t("readSource"))} · ${esc(host(x.source))} ↗`)}</p>
    </li>`).join("");

  panel.innerHTML = `
    <button class="close" aria-label="${esc(t("close"))}">×</button>
    <div class="p-head">
      ${avatar(o, "lg")}
      <div>
        <h2>${esc(I18n.pick(o.name))}</h2>
        <p class="muted">${esc(I18n.role(o.role, o.district))}${party}</p>
        <span class="tag ${Score.category(o)}">${esc(t("tier")[o.tier])}</span>
      </div>
    </div>
    <div class="p-score">
      <div class="big"><b>${s.checked ? s.total.toFixed(1).replace("-", "−") : "—"}</b></div>
      ${stat(t("colW"), s.Wx + s.S)}${stat(t("colP"), s.Px)}${stat(t("colA"), s.A)}${stat(t("colD"), s.D + s.silence, true)}
    </div>
    ${o.note ? `<p class="note">${esc(I18n.pick(o.note))}</p>` : ""}
    ${sums.length ? `<div class="calc-sum"><h3>${esc(c.title)}</h3><p>${sums.join("<br>")}</p></div>` : ""}
    <h3>${esc(t("records"))} <span class="muted">(${recs.length})</span></h3>
    <ol class="recs">${items || `<li class="muted">${esc(t("noRecords"))}</li>`}</ol>
    ${o.district_source ? `<p class="muted small">${link(o.district_source, esc(t("districtSource")))}</p>` : ""}`;
  panel.querySelector(".close").onclick = () => select(null);
}

load();

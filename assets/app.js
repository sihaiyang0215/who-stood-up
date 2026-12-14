const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => (n ? String(Math.round(n * 10) / 10) : "–");
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");

const state = { inc: null, cat: "all", party: false, prelim: false, open: new Set() };

async function load() {
  I18n.init();
  const idx = await (await fetch("data/index.json")).json();
  const id = new URLSearchParams(location.search).get("i") || idx.incidents[0];
  state.inc = await (await fetch(`data/incidents/${encodeURIComponent(id)}.json`)).json();

  document.getElementById("tabs").onclick = (e) => {
    const cat = e.target.dataset?.cat;
    if (cat) { state.cat = cat; render(); }
  };
  document.getElementById("showParty").onchange = (e) => { state.party = e.target.checked; render(); };
  document.getElementById("prelim").onchange = (e) => { state.prelim = e.target.checked; render(); };
  document.querySelector("#board tbody").onclick = (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    state.open.has(tr.dataset.id) ? state.open.delete(tr.dataset.id) : state.open.add(tr.dataset.id);
    render();
  };
  render();
}

// Photo with initials fallback. Missing or broken images never leave a hole.
function initials(name) {
  const n = name.trim();
  if (/[㐀-鿿]/.test(n[0])) return n[0];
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
  document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.cat === state.cat));
}

const pending = (o) => state.inc.records.filter((r) => r.official === o.id && r.status !== "verified").length;

function render() {
  renderStatic();
  const inc = state.inc;
  const t = (k) => I18n.t(k);

  document.getElementById("incident").innerHTML = `
    ${inc.example ? `<p class="warn">⚠️ ${esc(t("exampleBanner"))}</p>` : ""}
    ${state.prelim ? `<p class="warn">⚠️ ${esc(t("prelimBanner"))}</p>` : ""}
    <div class="victim">
      ${inc.victim ? avatar(inc.victim, "lg") : ""}
      <div>
        <h2>${esc(I18n.pick(inc.title))}</h2>
        <p class="muted">${esc(inc.date)} · ${esc(I18n.pick(inc.location))}</p>
        <p>${esc(I18n.pick(inc.summary))}</p>
        ${inc.sources?.length ? `<details><summary>${esc(t("incidentSources"))}</summary><ul>${inc.sources.map((x) =>
          `<li><a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.outlet)}</a> <span class="muted">${esc(x.date)}</span></li>`).join("")}</ul></details>` : ""}
      </div>
    </div>`;

  const rows = inc.officials
    .map((o) => ({ o, s: Score.scoreOfficial(o, inc, { prelim: state.prelim }), cat: Score.category(o) }))
    .filter((r) => state.cat === "all" || r.cat === state.cat)
    .sort((a, b) => (b.s.checked - a.s.checked) || (b.s.total - a.s.total));

  const tbody = document.querySelector("#board tbody");
  tbody.innerHTML = rows.map(({ o, s, cat }, i) => {
    const name = I18n.pick(o.name);
    const party = state.party && o.party ? `<span class="party">${esc(I18n.t("party")[o.party] || o.party)}</span>` : "";
    const ded = s.D + s.silence;
    const main = `
      <tr data-id="${esc(o.id)}" class="row ${state.open.has(o.id) ? "open" : ""}">
        <td class="rank">${s.checked ? i + 1 : ""}</td>
        <td class="who">${avatar(o)}<span>${esc(name)} ${party}</span></td>
        <td>${esc(I18n.role(o.role))}<br><span class="tag ${cat}">${esc(I18n.t("tier")[o.tier])}</span></td>
        <td class="num">${fmt(s.W * Score.RULES.tier[o.tier].r)}</td><td class="num">${fmt(s.P * Score.RULES.tier[o.tier].r)}</td><td class="num">${fmt(s.A)}</td>
        <td class="num">${ded ? "−" + fmt(ded) : "–"}</td>
        <td class="num total">${s.checked ? String(s.total).replace("-", "−") : "—"}</td>
        <td><span class="band ${Score.band(s)}">${esc(t("band")[Score.band(s)])}</span>${pending(o) ? `<br><span class="status">+${pending(o)} ${esc(t("status").unverified)}</span>` : ""}</td>
      </tr>`;
    if (!state.open.has(o.id)) return main;
    const recs = inc.records.filter((r) => r.official === o.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const typeLabel = { W: t("colW"), P: t("colP"), A: t("colA"), D: t("colD") };
    const list = recs.length
      ? recs.map((r) => `<li class="${r.status === "verified" ? "" : "pending"}"><span class="muted">${esc(r.date)}</span>
          <b>${esc(typeLabel[r.type] || r.type)}</b> ${esc(I18n.pick(r.summary))}
          ${r.type === "W" && r.condemn ? `<span class="grade c${r.condemn}">${esc(t("condemn")[r.condemn])}</span>` : ""}
          ${r.type === "W" && r.demand ? `<span class="grade">${esc(t("demand")[r.demand])}</span>` : ""}
          ${r.quote ? `<q>${esc(r.quote)}</q>` : ""}
          ${r.status === "verified" ? "" : `<span class="status">${esc(t("status")[r.status] || r.status)}</span>`}
          ${r.under_pressure ? `<a class="pressure" href="${esc(safeUrl(r.pressure_source))}" target="_blank" rel="noopener">${esc(t("pressure"))}</a>` : ""}
          <a href="${esc(safeUrl(r.source))}" target="_blank" rel="noopener">${esc(t("source"))}</a></li>`).join("")
      : `<li class="muted">${esc(t("noRecords"))}</li>`;
    const note = o.note ? `<p class="note">${esc(I18n.pick(o.note))}</p>` : "";
    return main + `<tr class="detail"><td></td><td colspan="8">${note}<b>${esc(t("records"))}</b><ul>${list}</ul></td></tr>`;
  }).join("");

  // Symmetry check: politicians only (public figures have no party affiliation to compare).
  const bal = document.getElementById("balance");
  bal.hidden = !state.party;
  if (state.party) {
    const g = {};
    for (const o of inc.officials) {
      if (Score.category(o) !== "politician" || !o.party) continue;
      const s = Score.scoreOfficial(o, inc, { prelim: state.prelim });
      if (s.checked) (g[o.party] ||= []).push(s.total);
    }
    bal.querySelector("ul").innerHTML = Object.entries(g).map(([p, v]) =>
      `<li>${esc(t("party")[p] || p)}: ${esc(t("avg"))} ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} (n=${v.length})</li>`).join("");
  }

  const people = [inc.victim, ...inc.officials].filter((p) => p?.photo?.src);
  document.querySelector(".credits").hidden = people.length === 0;
  document.getElementById("credits").innerHTML = people.map((p) => {
    const ph = p.photo;
    const src = ph.source ? `<a href="${esc(safeUrl(ph.source))}" target="_blank" rel="noopener">${esc(ph.author || ph.source)}</a>` : esc(ph.author || "");
    return `<li>${esc(I18n.pick(p.name))}: ${src}${ph.license ? ` · ${esc(ph.license)}` : ""}</li>`;
  }).join("");
}

load();

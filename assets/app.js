const PARTY = { D: "民主党", R: "共和党", I: "独立" };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => (n ? (Math.round(n * 10) / 10).toString() : "–");

async function load() {
  const idx = await (await fetch("data/index.json")).json();
  const id = new URLSearchParams(location.search).get("i") || idx.incidents[0];
  const inc = await (await fetch(`data/incidents/${encodeURIComponent(id)}.json`)).json();
  render(inc);
}

function render(inc) {
  document.getElementById("incident").innerHTML = `
    ${inc.example ? '<p class="warn">⚠️ 示例数据（虚构）—— 仅用于演示评分规则</p>' : ""}
    <h2>${esc(inc.title)}</h2>
    <p class="muted">${esc(inc.date)} · ${esc(inc.location)}</p>
    <p>${esc(inc.summary)}</p>`;

  const rows = inc.officials
    .map((o) => ({ o, s: Score.scoreOfficial(o, inc) }))
    .sort((a, b) => b.s.total - a.s.total);
  const show = document.getElementById("showParty").checked;

  document.querySelector("#board tbody").innerHTML = rows.map(({ o, s }) => `
    <tr>
      <td>${esc(o.name)}${show ? ` <span class="party">${esc(PARTY[o.party] || o.party)}</span>` : ""}</td>
      <td>${esc(o.role)} <span class="tier">${o.tier}</span></td>
      <td>${fmt(s.W)}</td><td>${fmt(s.P)}</td><td>${fmt(s.A)}</td>
      <td>${s.D + s.silence ? "−" + fmt(s.D + s.silence) : "–"}</td>
      <td class="total">${s.checked ? s.total : "—"}</td>
      <td><span class="band">${Score.band(s)}</span></td>
    </tr>`).join("");

  const bal = document.getElementById("balance");
  bal.hidden = !show;
  if (show) {
    const g = {};
    for (const { o, s } of rows) if (s.checked) (g[o.party] ||= []).push(s.total);
    bal.querySelector("ul").innerHTML = Object.entries(g).map(([p, v]) =>
      `<li>${esc(PARTY[p] || p)}：平均 ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} 分（n=${v.length}）</li>`).join("");
  }
  document.getElementById("showParty").onchange = () => render(inc);
}

load();

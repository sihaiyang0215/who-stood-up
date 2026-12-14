// 评分引擎 v0.1 —— 规则见 METHODOLOGY.md。党派不参与任何计算。
(function (root) {
  const RULES = {
    version: "0.1",
    wordPts: [0, 4, 8, 14, 20],
    presencePts: 8, presenceLight: 4, presenceCap: 15,
    actionPts: { formal: 15, resource: 15, outcome: 20 }, actionCap: 50,
    tier: {
      A: { r: 0.5, silence: 20 },
      B: { r: 1.0, silence: 8 },
      C: { r: 1.0, silence: 0 },
    },
    deduct: { blame: 30, false_claim: 15, exploit: 10 },
    silenceDay: 14,
    min: -50, max: 100,
  };

  const days = (a, b) => Math.round((new Date(a) - new Date(b)) / 86400000);
  const tWords = (d) => (d <= 3 ? 1 : d <= 7 ? 0.8 : d <= 14 ? 0.5 : 0.3);
  const tAction = (d) => (d <= 30 ? 1 : 0.7);

  function scoreOfficial(o, incident) {
    const recs = incident.records.filter((r) => r.official === o.id && r.status === "verified");
    const tier = RULES.tier[o.tier];
    const out = { W: 0, P: 0, A: 0, D: 0, silence: 0, first: null, total: 0 };

    // 言辞：只取一条最高（及时性折算后）
    for (const r of recs.filter((r) => r.type === "W")) {
      const v = RULES.wordPts[r.level] * tWords(days(r.date, incident.day0));
      out.W = Math.max(out.W, v);
    }
    // 到场：逐次累加，上限 15
    for (const r of recs.filter((r) => r.type === "P")) {
      out.P += (r.light ? RULES.presenceLight : RULES.presencePts) * tWords(days(r.date, incident.day0));
    }
    out.P = Math.min(out.P, RULES.presenceCap);
    // 行动：每类只计一次（取最及时的），上限 50
    const best = {};
    for (const r of recs.filter((r) => r.type === "A")) {
      const v = RULES.actionPts[r.kind] * tAction(days(r.date, incident.day0));
      best[r.kind] = Math.max(best[r.kind] || 0, v);
    }
    out.A = Math.min(Object.values(best).reduce((s, v) => s + v, 0), RULES.actionCap);
    // 扣分
    for (const r of recs.filter((r) => r.type === "D")) out.D += RULES.deduct[r.kind] || 0;
    // 借题发挥只在本人无行动时扣
    if (out.A > 0) out.D -= recs.filter((r) => r.type === "D" && r.kind === "exploit").length * RULES.deduct.exploit;

    const positive = recs.filter((r) => r.type !== "D");
    out.first = positive.map((r) => r.date).sort()[0] || null;
    const silentBy = !out.first || days(out.first, incident.day0) > RULES.silenceDay;
    if (silentBy && (incident.silence_checked || []).includes(o.id)) {
      out.silence = out.first ? tier.silence / 2 : tier.silence;
    }

    const raw = tier.r * (out.W + out.P) + out.A - out.D - out.silence;
    out.total = Math.round(Math.max(RULES.min, Math.min(RULES.max, raw)));
    out.checked = (incident.silence_checked || []).includes(o.id) || positive.length > 0;
    return out;
  }

  function band(s) {
    if (!s.checked) return "待核查";
    if (s.total >= 60) return "尽责";
    if (s.total >= 30) return "有所作为";
    if (s.total >= 1) return "表面功夫";
    return "失职 / 有害";
  }

  const api = { RULES, scoreOfficial, band };
  if (typeof module !== "undefined") module.exports = api;
  else root.Score = api;
})(this);

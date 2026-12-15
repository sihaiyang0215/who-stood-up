// Scoring engine v0.2. Rules: METHODOLOGY.md. Party is never read here.
(function (root) {
  const RULES = {
    version: "0.28",
    // Words = best condemnation strength + best concrete demand (max 12 + 8 = 20).
    // condemn 1 = mourns the victim, or only makes a demand, without naming the violence.
    condemnPts: [0, 2, 5, 9, 12],
    // A condemn-1 statement marked `platitude` neither mourns the victim nor names the violence nor
    // makes a demand: only general appeals (unity, peace, love) or another topic.
    platitudePts: 0,
    demandPts: [0, 4, 8],
    // Facing the race issue: names anti-Asian prejudice or hate as a problem in the person's own words,
    // or confronts tension between communities and says what the problem is. Once per person.
    racePts: 5,
    // Tier C showing up, by where the person holds office: coming is expected of New York officials,
    // less so of officials from elsewhere, and a visit by the President or a cabinet member weighs most.
    reach: { local: 0.5, elsewhere: 1.0, national: 1.2 },
    presencePts: 8, presenceLight: 4, presenceCap: 15,
    // A vigil (kind "vigil") is mostly being seen: worth little for a politician. Marches and rallies
    // demand justice and keep full points.
    // Public figures have no office, so for them it keeps full points.
    presenceVigil: 2,
    // How many records count (the best ones): condemnation, demand, and per action kind.
    // Politicians: two condemnations, two demands, every action. Public figures: every
    // condemnation, two demands, two actions per kind (overridden in their tier below).
    count: { condemn: 2, demand: 2, action: Infinity },
    // Action kinds; total capped.
    // aid = comfort for the victim's family (visas, donations, aid funds). It shares the resource slot,
    // so only the better of the two counts. For politicians it is worth less than fighting the crime;
    // a public figure has no powers, so their aid counts as a full resource (tier P aid).
    actionPts: { formal: 15, organize: 15, resource: 15, outcome: 20, aid: 5 }, actionCap: 50,
    // Public figures speak instead of legislating: each extra day with a statement adds, capped.
    sustainedPts: 2, sustainedCap: 10,
    // r = multiplier on words; p = multiplier on showing up (expected of A and B, extra effort for C);
    // silence = penalty when expected and silent; cap = action cap when it differs from actionCap;
    // aid = points for aid to the family when they differ from actionPts.aid.
    tier: {
      A: { r: 0.5, p: 0.25, silence: 20 }, // politician with direct authority over the case
      B: { r: 1.0, p: 0.25, silence: 8 },  // politician representing the location / victim's home
      C: { r: 1.0, p: 1.0, silence: 0 }, // p depends on reach, below  // politician outside A/B who chose to respond
      P: { r: 2.0, p: 1.0, silence: 0, cap: 35, aid: 15, sustained: true, count: { condemn: Infinity, demand: 2, action: 2 } }, // public figure: no office, so words weigh more
    },
    deduct: { blame: 30, excuse: 20, false_claim: 15, deflect: 10 },
    // A record made only after documented public pressure on that person is discounted.
    pressure: { words: 0.5, action: 0.75 },
    silenceDay: 14,
    // The President, Vice President and cabinet hear of a local case later: their words windows are this many times longer.
    nationalWindow: 2,
    min: -50, max: 100,
  };

  const days = (a, b) => Math.round((new Date(a) - new Date(b)) / 86400000);
  const tWords = (d) => (d <= 3 ? 1 : d <= 7 ? 0.8 : d <= 14 ? 0.5 : 0.3);
  const tAction = (d) => (d <= 30 ? 1 : 0.7);
  const pw = (r) => (r.under_pressure ? RULES.pressure.words : 1);
  // Sum of the best n parts; marks the ones that count as used.
  const topSum = (parts, n) => {
    const top = [...parts].sort((a, b) => b.v - a.v).slice(0, n);
    top.forEach((x) => (x.used = true));
    return top.reduce((s, x) => s + x.v, 0);
  };
  const category = (o) => (o.tier === "P" ? "public" : "politician");

  function scoreOfficial(o, incident, opts = {}) {
    const tier = RULES.tier[o.tier];
    if (!tier) throw new Error(`Unknown tier "${o.tier}" for ${o.id}`);
    // Every record counts except claims (promises with nothing to check yet) and excluded records.
    const counted = (r) => r.status !== "claim" && r.status !== "excluded";
    const recs = incident.records.filter((r) => r.official === o.id && counted(r));
    const out = { W: 0, P: 0, A: 0, D: 0, silence: 0, first: null, total: 0 };
    // How each record was counted, for display: record -> { parts, ... }.
    const items = new Map();
    out.items = items;
    const stretch = o.reach === "national" ? RULES.nationalWindow : 1;
    const tw = (date) => tWords(days(date, incident.day0) / stretch);

    // Words: best condemnation and best demand, each after timeliness and pressure factors.
    const cs = [], ds = [];
    let raceBest = null;
    for (const r of recs.filter((r) => r.type === "W")) {
      const t = tw(r.date), p = pw(r), f = t * p;
      if (r.platitude && (r.condemn !== 1 || r.demand)) throw new Error(`A platitude is condemn 1 with no demand (${o.id})`);
      const cp = r.platitude ? RULES.platitudePts : RULES.condemnPts[r.condemn ?? 0], dp = RULES.demandPts[r.demand ?? 0];
      if (cp === undefined || dp === undefined) throw new Error(`Bad condemn/demand on a ${o.id} record`);
      const it = { t, p, c: { base: cp, v: cp * f }, d: r.demand ? { base: dp, v: dp * f } : null };
      items.set(r, it);
      cs.push(it.c);
      if (it.d) ds.push(it.d);
      if (r.race_candor) {
        it.race = { base: RULES.racePts, v: RULES.racePts * f };
        if (!raceBest || it.race.v > raceBest.v) raceBest = it.race;
      }
    }
    if (raceBest) raceBest.used = true;
    out.race = raceBest ? raceBest.v : 0;
    const count = tier.count || RULES.count;
    const c = topSum(cs, count.condemn), d = topSum(ds, count.demand);
    out.W = c + d + out.race;
    out.Wbest = { c, d };
    // Showed up: each appearance adds, capped.
    for (const r of recs.filter((r) => r.type === "P")) {
      const vigil = r.kind === "vigil" && o.tier !== "P";
      const pts = vigil ? RULES.presenceVigil : r.light ? RULES.presenceLight : RULES.presencePts;
      const t = tw(r.date), p = pw(r);
      items.set(r, { base: pts, t, p, v: pts * t * p, vigil });
      out.P += pts * t * p;
    }
    out.Praw = out.P;
    out.P = Math.min(out.P, RULES.presenceCap);
    // Action: best record per kind, summed, capped.
    const best = {};
    for (const r of recs.filter((r) => r.type === "A")) {
      const pts = r.kind === "aid" ? tier.aid ?? RULES.actionPts.aid : RULES.actionPts[r.kind];
      if (pts === undefined) throw new Error(`Unknown action kind "${r.kind}"`);
      const slot = r.kind === "aid" ? "resource" : r.kind;
      const t = tAction(days(r.date, incident.day0)), p = r.under_pressure ? RULES.pressure.action : 1;
      const it = { base: pts, t, p, v: pts * t * p };
      items.set(r, it);
      (best[slot] = best[slot] || []).push(it);
    }
    out.Araw = Object.values(best).reduce((s, list) => s + topSum(list, count.action), 0);
    out.Acap = tier.cap ?? RULES.actionCap;
    out.A = Math.min(out.Araw, out.Acap);
    // Deductions.
    for (const r of recs.filter((r) => r.type === "D")) {
      const pts = RULES.deduct[r.kind];
      if (pts === undefined) throw new Error(`Unknown deduction kind "${r.kind}"`);
      out.D += pts;
      items.set(r, { v: -pts });
    }
    // Sustained voice (public figures): days with a statement beyond the first.
    out.S = 0;
    if (tier.sustained) {
      const daysSaid = new Set(recs.filter((r) => r.type === "W").map((r) => r.date)).size;
      out.S = Math.min(Math.max(daysSaid - 1, 0) * RULES.sustainedPts, RULES.sustainedCap);
    }

    const positive = recs.filter((r) => r.type !== "D");
    out.first = positive.map((r) => r.date).sort()[0] || null;
    const checked = (incident.silence_checked || []).includes(o.id);
    const lateOrSilent = !out.first || days(out.first, incident.day0) > RULES.silenceDay;
    if (lateOrSilent && checked) out.silence = out.first ? tier.silence / 2 : tier.silence;

    // Weighted words and showing up, as they enter the total.
    out.Wx = tier.r * out.W;
    const pMult = o.tier === "C" ? RULES.reach[o.reach] ?? RULES.reach.elsewhere : tier.p;
    out.r = tier.r;
    out.pMult = pMult;
    out.Px = pMult * out.P;
    const raw = out.Wx + out.Px + out.S + out.A - out.D - out.silence;
    // One decimal; the small epsilon keeps x.x5 from rounding down through float error.
    out.total = Math.round(Math.max(RULES.min, Math.min(RULES.max, raw)) * 10 + 1e-9) / 10;
    out.checked = checked || recs.length > 0;
    return out;
  }

  // Band keys; labels live in i18n.js.
  function band(s) {
    if (!s.checked) return "unchecked";
    if (s.total >= 60) return "good";
    if (s.total >= 30) return "some";
    if (s.total >= 1) return "token";
    return "fail";
  }

  const api = { RULES, scoreOfficial, band, category };
  if (typeof module !== "undefined") module.exports = api;
  else root.Score = api;
})(this);

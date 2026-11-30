// Classify → cluster → rank. Pure functions, no LLM cost.
import { SECTORS, IMPACT_TERMS } from "./config";

const STOP = new Set("a an the of to in on for and or with by at from as is are was were be its it this that after over into amid says said new india indian india's report reports could will may up down per cent percent rs crore lakh vs firm firms company companies".split(" "));

const tokens = (s) =>
  s.toLowerCase().replace(/[^a-z0-9&\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Multi-label sector classification by keyword hits on title (weighted x2) + description. */
export function classify(article) {
  const t = ` ${article.title.toLowerCase()} `;
  const d = ` ${article.description.toLowerCase()} `;
  const scores = {};
  for (const [sector, kws] of Object.entries(SECTORS)) {
    let s = 0;
    for (const k of kws) {
      if (t.includes(k)) s += 2;
      else if (d.includes(k)) s += 1;
    }
    if (s > 0) scores[sector] = s;
  }
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return [];
  const top = ranked[0][1];
  // keep primary + any secondary sector that's at least 60% as strong
  return ranked.filter(([, s]) => s >= Math.max(2, top * 0.6)).map(([k]) => k).slice(0, 2);
}

// Distinctive tokens: proper nouns (capitalised, not sentence-initial) + figures like 5.25%, $300, 4,200.
const MONTHS = new Set("january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday".split(" "));
const distinct = (text, lowerVocab) => {
  const out = new Set();
  (text.match(/[$₹]?\d[\d,.]*%?/g) || []).forEach((n) => { const v = n.replace(/[,.]$/, ""); if (v.replace(/\D/g, "").length >= 2) out.add(v); });
  text.split(/\s+/).forEach((w) => { const c = w.replace(/[^A-Za-z&-]/g, ""); const l = c.toLowerCase(); if (c.length > 2 && /^[A-Z]/.test(c) && !STOP.has(l) && !MONTHS.has(l) && !lowerVocab.has(l)) out.add(l); });
  return out;
};

/**
 * Clustering: the same story reported by many outlets becomes one card.
 * Merge if (a) title-token Jaccard > 0.34, or (b) they share >= 2 distinctive tokens (entities/figures),
 * or (c) they share one RARE entity (<= 3 articles today, e.g. a company name) plus some title overlap.
 * MVP: greedy O(n^2) on ~1-2k items. v2: embeddings + HDBSCAN.
 */
export function cluster(articles) {
  // A capitalised word only counts as an entity if it never appears in lower case anywhere today
  // (so "Government", "Pharma" in Title-Case headlines don't count; "Dashkart", "RBI" do).
  const lowerVocab = new Set();
  articles.forEach((a) => `${a.title} ${a.description}`.split(/\s+/).forEach((w) => { const c = w.replace(/[^A-Za-z&-]/g, ""); if (/^[a-z]/.test(c)) lowerVocab.add(c); }));
  const items = articles.map((a) => ({ ...a, _tok: new Set(tokens(a.title)), _ent: distinct(`${a.title} ${a.description.split(/\s+/).slice(0, 40).join(" ")}`, lowerVocab) }));
  const df = {};
  items.forEach((a) => a._ent.forEach((e) => (df[e] = (df[e] || 0) + 1)));
  const maxDf = Math.max(4, Math.round(items.length * 0.01)); // ignore entities too common to discriminate
  const clusters = [];
  for (const a of items) {
    let best = null, bestSim = 0;
    for (const c of clusters) {
      const inter = [...a._tok].filter((w) => c.tok.has(w)).length;
      const union = new Set([...a._tok, ...c.tok]).size || 1;
      const jac = inter / union;
      const shared = [...a._ent].filter((e) => c.seed.has(e) && df[e] <= maxDf);
      const rare = shared.some((e) => /[a-z]/.test(e) && df[e] <= 3);
      const sim = jac + 0.15 * shared.length;
      if ((jac > 0.34 || shared.length >= 2 || (rare && jac >= 0.15)) && sim > bestSim) { best = c; bestSim = sim; }
    }
    if (best) {
      best.articles.push(a);
      a._tok.forEach((w) => best.tok.add(w));
    } else {
      clusters.push({ articles: [a], tok: new Set(a._tok), seed: new Set(a._ent) });
    }
  }
  return clusters.map((c, i) => {
    const sectors = {};
    c.articles.forEach((a) => (a.sectors || []).forEach((s, j) => (sectors[s] = (sectors[s] || 0) + (j === 0 ? 2 : 1))));
    return {
      id: `c${i}`,
      articles: c.articles.map(({ _tok, _ent, ...rest }) => rest),
      sources: [...new Set(c.articles.map((a) => a.source))],
      sectors: Object.entries(sectors).sort((a, b) => b[1] - a[1]).map(([k]) => k),
      latest: c.articles.reduce((m, a) => (a.publishedAt > m ? a.publishedAt : m), c.articles[0].publishedAt),
    };
  });
}

/**
 * Score = coverage (how many outlets) + recency + source credibility + impact signals + personal relevance.
 * Weights are explicit so they can be A/B tested.
 */
export function score(c, profile = {}) {
  const coverage = Math.min(c.sources.length, 5) / 5;                       // 0..1
  const ageH = (Date.now() - new Date(c.latest).getTime()) / 3.6e6;
  const recency = Math.pow(0.5, Math.max(ageH, 0) / 12);                    // 12h half-life
  const credibility = c.articles.some((a) => a.tier === 1) ? 1 : 0.6;
  const text = c.articles.map((a) => `${a.title} ${a.description}`).join(" ").toLowerCase();
  const impact = Math.min(IMPACT_TERMS.filter((t) => text.includes(t)).length, 4) / 4;
  const watch = (profile.watchlist || "").toLowerCase().split(",").map((s) => s.trim()).filter((s) => s.length > 1);
  const watchHit = watch.some((w) => text.includes(w)) ? 1 : 0;
  const ownSector = profile.occupationSector && c.sectors.includes(profile.occupationSector) ? 1 : 0;
  const s = 0.30 * coverage + 0.25 * recency + 0.10 * credibility + 0.20 * impact + 0.10 * watchHit + 0.05 * ownSector;
  return Math.round(s * 1000) / 1000;
}

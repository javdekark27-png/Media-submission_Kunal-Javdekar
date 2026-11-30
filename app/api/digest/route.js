import { ingest } from "@/lib/ingest";
import { classify, cluster, score } from "@/lib/pipeline";
import { summarizeSector, extractiveSector, hasKey, llmInfo } from "@/lib/llm";
import { SECTOR_LIST, WORDS, LIMITS, PAYWALLED } from "@/lib/config";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

// Output cache: identical (profile, view, length) within 15 min reuses the brief → fewer LLM calls.
const RESP_CACHE = new Map();
const IMPACT_W = { High: 0.15, Medium: 0.05, Low: 0 };

/**
 * POST { profile, words, view: "top" | "sector", sector?, refresh? }
 *  view=top    → "Your top 5" (one LLM call) + per-sector metadata for the tabs (no LLM)
 *  view=sector → full brief for one sector (one LLM call), generated when the tab is opened
 * Lazy, per-view generation keeps each request small (fits free-tier rate limits) and avoids
 * paying for sectors the reader never opens.
 */
export async function POST(req) {
  const t0 = Date.now();
  const body = await req.json().catch(() => ({}));
  const profile = body.profile || {};
  const view = body.view === "sector" ? "sector" : "top";
  const words = Math.min(WORDS.max, Math.max(WORDS.min, Math.round((body.words || WORDS.default) / WORDS.step) * WORDS.step));
  const sectors = (profile.interests || []).filter((s) => SECTOR_LIST.includes(s)).slice(0, LIMITS.maxSectors);
  if (!sectors.length) return Response.json({ error: "Pick at least one sector" }, { status: 400 });
  if (view === "sector" && !sectors.includes(body.sector)) return Response.json({ error: "Unknown sector" }, { status: 400 });

  const key = JSON.stringify({ p: [profile.role, profile.occupationSector, profile.watchlist, profile.goal, profile.company], sectors, words, view, s: body.sector });
  const hit = RESP_CACHE.get(key);
  if (hit && Date.now() - hit.at < 15 * 60 * 1000 && !body.refresh) return Response.json({ ...hit.data, cached: true });

  // 1. Ingest (shared, cached)  2. Classify  3. Cluster  4. Rank — all deterministic, no LLM cost
  const { articles, mode, sourcesOk } = await ingest();
  const tagged = articles.map((a) => ({ ...a, sectors: classify(a) })).filter((a) => a.sectors.length);
  const clusters = cluster(tagged).map((c) => ({ ...c, score: score(c, profile) }));

  // Each story belongs to ONE sector: its primary sector if the reader follows it, else its best secondary.
  clusters.forEach((c) => { c.home = c.sectors.find((x) => sectors.includes(x)); });
  const bySector = Object.fromEntries(sectors.map((s) => [s, clusters.filter((c) => c.home === s).sort((a, b) => b.score - a.score)]));

  // 5. Select what to summarise for this view
  let label, picked;
  if (view === "top") {
    const per = {};
    picked = clusters.filter((c) => c.home).sort((a, b) => b.score - a.score)
      .filter((c) => (per[c.home] = (per[c.home] || 0) + 1) <= 2) // max 2 per sector keeps the top 5 diverse
      .slice(0, LIMITS.topStories);
    label = `Top stories across the reader's sectors (${sectors.join(", ")}); each cluster's sector is noted where it differs`;
  } else {
    picked = bySector[body.sector].slice(0, LIMITS.storiesPerSector);
    label = body.sector;
  }

  // 6. Summarise (LLM, or extractive fallback)
  let aiMode = hasKey() ? "gpt" : "extractive";
  let out, note = "";
  if (!picked.length) out = { sector_pulse: "No major stories in this window.", stories: [] };
  else if (aiMode === "gpt") {
    try { out = await summarizeSector({ profile, sector: label, words, clusters: picked }); }
    catch (e) {
      console.error("LLM failed:", e.message);
      out = extractiveSector({ sector: label, words, clusters: picked });
      aiMode = "partial";
      note = /429|Rate limited/.test(e.message) ? "The free AI tier is busy right now. Showing extractive summaries; tap Refresh in a minute." : "The AI call failed. Showing extractive summaries.";
    }
  } else out = extractiveSector({ sector: label, words, clusters: picked });

  // 7. Re-attach ground truth (sources, links, timestamps); never trust the model for these.
  //    Validate citations and highlights against what actually exists.
  const byId = Object.fromEntries(picked.map((c) => [c.id, c]));
  const stories = (out.stories || []).filter((s) => byId[s.id]).map((s) => {
    const c = byId[s.id];
    const arts = c.articles.slice(0, 5);
    const links = arts.map((a, i) => ({
      ref: i + 1, source: a.source, url: a.url, title: a.title, publishedAt: a.publishedAt, tier: a.tier,
      paywalled: PAYWALLED.some((p) => a.source.startsWith(p)),
    }));
    const bullets = (s.what_happened || [])
      .map((b) => (typeof b === "string" ? { text: b, refs: [] } : b))
      .filter((b) => b && b.text)
      .map((b) => ({ text: b.text, refs: [...new Set((b.refs || []).map(Number))].filter((r) => r >= 1 && r <= links.length) }));
    const text = `${s.tldr || ""} ${bullets.map((b) => b.text).join(" ")}`;
    const highlights = (s.highlights || []).filter((h) => typeof h === "string" && h.length > 1 && text.includes(h)).slice(0, 3);
    // "Read full story": free tier-1 first, then any tier-1, then most recent.
    const primary = [...links].sort((a, b) => (a.paywalled - b.paywalled) || (a.tier - b.tier) || (b.publishedAt > a.publishedAt ? 1 : -1))[0];
    const earliest = arts.reduce((m, a) => (a.publishedAt < m ? a.publishedAt : m), arts[0].publishedAt);
    return {
      ...s,
      what_happened: bullets,
      what_to_watch: (s.what_to_watch || []).slice(0, 2),
      highlights,
      sector: c.home,
      score: c.score + (IMPACT_W[s.impact] || 0),
      sourceCount: c.sources.length,
      articleCount: c.articles.length,
      latest: c.latest,
      developing: new Date(c.latest) - new Date(earliest) > 20 * 3600 * 1000,
      primary,
      links,
    };
  });
  if (view === "top") stories.sort((a, b) => b.score - a.score);

  const data = {
    generatedAt: new Date().toISOString(),
    view, sector: body.sector || null,
    mode, aiMode, note, words,
    llm: llmInfo(),
    sector_pulse: out.sector_pulse,
    stories,
    // Tab metadata without any LLM cost: story count + the lead headline per sector
    sectors: sectors.map((s) => ({ sector: s, count: Math.min(bySector[s].length, LIMITS.storiesPerSector), lead: bySector[s][0]?.articles[0]?.title || null })),
    stats: {
      articlesScanned: articles.length,
      storyClusters: clusters.length,
      storiesForYou: sectors.reduce((n, s) => n + Math.min(bySector[s].length, LIMITS.storiesPerSector), 0),
      sources: sourcesOk,
      latencyMs: Date.now() - t0,
      tokens: out.usage || null,
    },
  };
  RESP_CACHE.set(key, { at: Date.now(), data });
  return Response.json(data);
}

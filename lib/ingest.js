import { XMLParser } from "fast-xml-parser";
import { SOURCES, LIMITS } from "./config";
import { SAMPLE_ARTICLES } from "./sample";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
let CACHE = { at: 0, data: null };
const CACHE_MS = 10 * 60 * 1000; // ingest once per 10 min, shared by all users

const strip = (s = "") =>
  String(typeof s === "object" ? s["#text"] ?? "" : s)
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

async function fetchFeed(url, source) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), LIMITS.feedTimeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (ExecBrief prototype; RSS reader)", Accept: "application/rss+xml, application/xml, text/xml" },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const doc = parser.parse(xml);
    let items = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? [];
    if (!Array.isArray(items)) items = [items];
    return items.map((it) => ({
      source: source.name,
      tier: source.tier,
      title: strip(it.title),
      description: strip(it.description ?? it.summary ?? it["content:encoded"] ?? "").slice(0, 600),
      url: typeof it.link === "string" ? it.link : it.link?.["@_href"] ?? it.guid?.["#text"] ?? it.guid ?? "",
      publishedAt: new Date(it.pubDate ?? it.published ?? it.updated ?? Date.now()).toISOString(),
    })).filter((a) => a.title && a.title.length > 15);
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

/** Returns { articles, mode: 'live'|'demo', sourcesOk } */
export async function ingest() {
  if (CACHE.data && Date.now() - CACHE.at < CACHE_MS) return CACHE.data;

  const jobs = SOURCES.flatMap((s) => s.feeds.map((f) => fetchFeed(f, s)));
  const results = await Promise.all(jobs);
  let articles = results.flat();

  // Exact-duplicate removal (same URL or identical title across sections of one publisher)
  const seen = new Set();
  articles = articles.filter((a) => {
    const k = (a.url || a.title).toLowerCase();
    if (seen.has(k) || seen.has(a.title.toLowerCase())) return false;
    seen.add(k); seen.add(a.title.toLowerCase());
    return true;
  });

  // Freshness window
  const cutoff = Date.now() - LIMITS.windowHours * 3600 * 1000;
  const fresh = articles.filter((a) => new Date(a.publishedAt).getTime() >= cutoff);
  if (fresh.length >= 40) articles = fresh;

  let data;
  if (articles.length >= 40) {
    data = { articles, mode: "live", sourcesOk: [...new Set(articles.map((a) => a.source))] };
  } else {
    // Graceful degradation: feeds blocked / offline → clearly-labelled demo dataset
    const now = Date.now();
    const demo = SAMPLE_ARTICLES.map((a, i) => ({ ...a, publishedAt: new Date(now - (i % 18) * 3600 * 1000).toISOString() }));
    data = { articles: demo, mode: "demo", sourcesOk: [...new Set(demo.map((a) => a.source))] };
  }
  CACHE = { at: Date.now(), data };
  return data;
}

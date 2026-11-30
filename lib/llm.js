import { SYSTEM_PROMPT, buildUserPrompt, bulletsFor } from "./prompt";

// Provider config. Any OpenAI-compatible Chat Completions API works.
//  - GROQ_API_KEY   → free tier, OpenAI's open-weight GPT model "openai/gpt-oss-120b" (no card needed)
//  - OPENAI_API_KEY → OpenAI (default gpt-4o-mini)
//  - LLM_BASE_URL / LLM_MODEL override either.
function provider() {
  if (process.env.GROQ_API_KEY) return { name: "Groq", key: process.env.GROQ_API_KEY, base: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b" };
  if (process.env.OPENAI_API_KEY) return { name: "OpenAI", key: process.env.OPENAI_API_KEY, base: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1", model: process.env.OPENAI_MODEL || "gpt-4o-mini" };
  return null;
}
export const llmInfo = () => {
  const p = provider();
  if (!p) return null;
  return { provider: p.name, model: process.env.LLM_MODEL || p.model };
};
export const hasKey = () => Boolean(provider());

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const parseJSON = (txt = "") => {
  const t = txt.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try { return JSON.parse(t); } catch { const m = t.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : {}; }
};

/** One GPT call for a set of story clusters. Retries once on rate limit (free tiers). */
export async function summarizeSector({ profile, sector, words, clusters }) {
  const p = provider();
  const model = process.env.LLM_MODEL || p.model;
  const body = {
    model,
    temperature: 0.2, // low = factual, consistent
    max_tokens: 2200, // bounded output keeps us inside free-tier tokens-per-minute
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt({ profile, sector, words, clusters }) },
    ],
  };
  if (/gpt-oss|^o\d/.test(model)) body.reasoning_effort = "low"; // reasoning models: keep thinking short

  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${process.env.LLM_BASE_URL || p.base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` },
      body: JSON.stringify(body),
    });
    if (res.status === 429 && attempt < 2) {
      const wait = Math.min(Number(res.headers.get("retry-after")) || 8, 20);
      await sleep(wait * 1000);
      continue;
    }
    if (res.status === 400 && body.response_format && attempt < 2) {
      const t = await res.text();
      if (/response_format|json/i.test(t)) { delete body.response_format; continue; } // provider without JSON mode
      throw new Error(`${p.name} 400: ${t.slice(0, 200)}`);
    }
    if (!res.ok) throw new Error(`${p.name} ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    return { ...parseJSON(json.choices?.[0]?.message?.content), usage: json.usage };
  }
  throw new Error("Rate limited");
}

/** No-API-key / API-failure fallback: extractive summary so the product never shows a blank screen. */
export function extractiveSector({ sector, words, clusters }) {
  const n = bulletsFor(words);
  const firstSentence = (t) => (t.match(/^.*?[.!?](\s|$)/)?.[0] || t).trim();
  const clip = (t, w) => { const x = t.split(/\s+/); return x.slice(0, w).join(" ") + (x.length > w ? "…" : ""); };
  return {
    sector_pulse: `${clusters.length} top ${sector} stories (extractive mode: AI summaries unavailable).`,
    stories: clusters.map((c) => {
      const arts = c.articles.slice(0, 5);
      const lead = arts.find((a) => a.description) || arts[0];
      return {
        id: c.id,
        headline: c.articles[0].title,
        tldr: clip(firstSentence(lead.description || lead.title), 25),
        what_happened: arts.filter((a) => a.description).slice(0, n).map((a) => ({ text: clip(a.description, 30), refs: [arts.indexOf(a) + 1] })),
        why_it_matters: "Connect an OpenAI key to get role-specific implications.",
        what_to_watch: [],
        highlights: [],
        impact: c.sources.length >= 3 ? "High" : c.sources.length === 2 ? "Medium" : "Low",
        sentiment: "Neutral",
        story_type: "Other",
        confidence: "low",
      };
    }),
  };
}

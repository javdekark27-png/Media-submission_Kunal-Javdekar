# ExecBrief: 1,000+ business stories a day, 5 minutes for you

Personalised GPT news briefs for Indian executives, grounded in reputed publishers (Mint, The Hindu, Hindu BusinessLine, ET, TOI, Business Standard, Moneycontrol).

## Deploy to Vercel (about 5 minutes)
1. Push this folder to a new GitHub repo (`git init && git add . && git commit -m init`, then push).
2. On vercel.com, click **Add New → Project**, import the repo, and keep the defaults (Next.js is auto-detected).
3. Under **Environment Variables**, add ONE of:
   - `GROQ_API_KEY`: **free, no card**. Get it at console.groq.com/keys. Runs OpenAI's open-weight GPT model `openai/gpt-oss-120b`.
   - `OPENAI_API_KEY`: paid OpenAI (default `gpt-4o-mini`, override with `OPENAI_MODEL`).
   With no key the app still works, but uses extractive (non-AI) summaries.
4. Click **Deploy**. Your public URL is `https://<project>.vercel.app`.

Local: `npm install && npm run dev`, then open http://localhost:3000. Put your key in `.env.local` (see `.env.example`).

## How it works
`app/api/digest/route.js` runs the pipeline:
1. **Ingest** (`lib/ingest.js`): ~20 RSS feeds fetched in parallel, cached for 10 min and shared by all users.
2. **Clean & tag** (`lib/pipeline.js`): drops duplicates, keeps a 36h freshness window, multi-label keyword sector classifier.
3. **Cluster**: the same story from several outlets becomes one card (title Jaccard plus shared entities/figures).
4. **Rank**: 0.30 coverage + 0.25 recency + 0.20 impact terms + 0.10 credibility + 0.10 watchlist + 0.05 own sector.
5. **Summarise** (`lib/prompt.js`, `lib/llm.js`): one GPT call for "Your top 5" on load; each sector's brief is generated only when its tab is opened (lazy, so requests stay small enough for free-tier rate limits and we don't pay for unopened sectors). JSON output; retries on rate limits; 15-min cache per profile. Facts are shared; only "why it matters" is personalised.
6. **Re-attach ground truth**: source links, timestamps and outlet counts come from the pipeline, never from the model.

Story card (executive format): TL;DR → cited "What happened" bullets (each [n] links to the outlet) → "Why it matters to you" (analysis, personalised) → "What to watch". Key figures and watchlist terms are highlighted; badges for New / Developing / Watchlist.
Every card has a "Read full story" button (best free tier-1 source, 🔒 marks likely paywalls), Save for later, and Select → export as PDF (browser Save as PDF), Email, WhatsApp or Copy.

Fallbacks: if the feeds are unreachable, a clearly-labelled illustrative demo dataset is used. If there's no key or the API fails, extractive summaries are shown.

Prototype simplifications: email OTP is simulated (any 6 digits) and the profile is stored in the browser.

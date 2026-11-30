"use client";
import { useEffect, useState, Fragment } from "react";
import { SECTOR_LIST, WORDS, STORY_TYPES, LIMITS } from "@/lib/config";

const ROLES = ["CXO / MD", "VP / Director", "Senior Manager", "Founder", "Investor / Fund Manager", "Consultant / Advisor"];
const AGE_BANDS = ["Under 30", "30–39", "40–49", "50–59", "60+"];
const GOALS = ["Competitive intelligence", "Investment decisions", "Client & board conversations", "Policy & regulatory tracking", "General awareness"];
const STEPS = ["Fetching RSS feeds from 7 publishers", "Removing duplicates & tagging sectors", "Clustering the same story across outlets", "Ranking by impact, recency & your profile", "GPT is writing your personalised brief"];

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const ago = (iso) => { const h = Math.round((Date.now() - new Date(iso)) / 3.6e6); return h < 1 ? "just now" : h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`; };

export default function App() {
  const [screen, setScreen] = useState("loading");
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const e = load("eb_session", null);
    const p = e ? load(`eb_profile_${e}`, null) : null;
    if (e && p) { setEmail(e); setProfile(p); setScreen("feed"); } else setScreen("login");
  }, []);

  const logout = () => { save("eb_session", null); setProfile(null); setEmail(""); setScreen("login"); };

  if (screen === "loading") return <div className="center muted">Loading…</div>;
  if (screen === "login") return <Login onDone={(e) => { setEmail(e); save("eb_session", e); const p = load(`eb_profile_${e}`, null); if (p) { setProfile(p); setScreen("feed"); } else setScreen("onboard"); }} />;
  if (screen === "onboard") return <Onboard email={email} initial={profile} onDone={(p) => { save(`eb_profile_${email}`, p); setProfile(p); setScreen("feed"); }} />;
  return <Feed profile={profile} onEdit={() => setScreen("onboard")} onLogout={logout} />;
}

/* ---------------- Login ---------------- */
function Login({ onDone }) {
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState("email");
  const [code, setCode] = useState("");
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return (
    <div className="auth">
      <div className="auth-hero">
        <div className="logo">Exec<span>Brief</span></div>
        <h1>1,000+ business stories a day.<br />The 5 minutes that matter to <em>you</em>.</h1>
        <p>We read Mint, The Hindu, ET, Business Standard and more, merge duplicate coverage, and use GPT to write a brief tuned to your role and sector, with a source link on every story.</p>
        <div className="hero-stats"><div><b>1,000+</b><span>articles scanned daily</span></div><div><b>~30</b><span>stories you actually need</span></div><div><b>100%</b><span>source-linked</span></div></div>
      </div>
      <div className="auth-card">
        {stage === "email" ? (<>
          <h2>Sign in with email</h2>
          <label>Work email<input type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && valid && setStage("code")} autoFocus /></label>
          <button className="btn primary" disabled={!valid} onClick={() => setStage("code")}>Send login code</button>
          <p className="fine">No password. We email you a one-time code.</p>
        </>) : (<>
          <h2>Enter your code</h2>
          <p className="fine">Sent to <b>{email}</b>. <span className="tag">Prototype: any 6 digits work</span></p>
          <label>6-digit code<input inputMode="numeric" maxLength={6} placeholder="••••••" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && code.length === 6 && onDone(email.toLowerCase())} autoFocus /></label>
          <button className="btn primary" disabled={code.length !== 6} onClick={() => onDone(email.toLowerCase())}>Verify & continue</button>
          <button className="btn link" onClick={() => setStage("email")}>Use a different email</button>
        </>)}
      </div>
    </div>
  );
}

/* ---------------- Onboarding ---------------- */
function Onboard({ email, initial, onDone }) {
  const [step, setStep] = useState(1);
  const [p, setP] = useState(initial || { name: "", ageBand: "", role: "", occupationSector: "", company: "", watchlist: "", goal: "", interests: [], words: WORDS.default });
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });
  const toggle = (s) => setP({ ...p, interests: p.interests.includes(s) ? p.interests.filter((x) => x !== s) : p.interests.length >= LIMITS.maxSectors ? p.interests : [...p.interests, s] });
  const ok1 = p.name.trim() && p.role && p.occupationSector;

  return (
    <div className="onboard">
      <div className="logo small">Exec<span>Brief</span></div>
      <div className="progress"><div style={{ width: step === 1 ? "50%" : "100%" }} /></div>
      {step === 1 ? (
        <div className="panel">
          <h2>Tell us about you</h2>
          <p className="muted">This shapes the &ldquo;Why it matters to you&rdquo; line on every story. The facts stay the same for everyone.</p>
          <div className="grid2">
            <label>Full name *<input value={p.name} onChange={set("name")} placeholder="Ananya Rao" /></label>
            <label>Age band<select value={p.ageBand} onChange={set("ageBand")}><option value="">Prefer not to say</option>{AGE_BANDS.map((a) => <option key={a}>{a}</option>)}</select></label>
            <label>Role / seniority *<select value={p.role} onChange={set("role")}><option value="">Select…</option>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
            <label>Sector you work in *<select value={p.occupationSector} onChange={set("occupationSector")}><option value="">Select…</option>{SECTOR_LIST.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label>Company <span className="opt">optional</span><input value={p.company} onChange={set("company")} placeholder="e.g. Tata Motors" /></label>
            <label>Primary use of news<select value={p.goal} onChange={set("goal")}><option value="">Select…</option>{GOALS.map((g) => <option key={g}>{g}</option>)}</select></label>
          </div>
          <label>Watchlist: companies or topics to always surface <span className="opt">comma-separated</span><input value={p.watchlist} onChange={set("watchlist")} placeholder="e.g. Maruti, RBI, EV policy, lithium" /></label>
          <div className="row end"><button className="btn primary" disabled={!ok1} onClick={() => setStep(2)}>Next: choose sectors →</button></div>
        </div>
      ) : (
        <div className="panel">
          <h2>Which sectors should we brief you on?</h2>
          <p className="muted">Pick up to {LIMITS.maxSectors}. Fewer sectors means a shorter, sharper brief.</p>
          <div className="chips">{SECTOR_LIST.map((s) => <button key={s} className={`chip ${p.interests.includes(s) ? "on" : ""}`} onClick={() => toggle(s)}>{p.interests.includes(s) ? "✓ " : ""}{s}</button>)}</div>
          <h3>Default summary length</h3>
          <WordSlider value={p.words} onChange={(w) => setP({ ...p, words: w })} />
          <div className="row between"><button className="btn ghost" onClick={() => setStep(1)}>← Back</button><button className="btn primary" disabled={!p.interests.length} onClick={() => onDone(p)}>Build my brief</button></div>
          <p className="fine">Signed in as {email}</p>
        </div>
      )}
    </div>
  );
}

function WordSlider({ value, onChange }) {
  const label = value <= 40 ? "Skim" : value <= 80 ? "Standard" : value <= 120 ? "Detailed" : "Deep dive";
  return (
    <div className="slider">
      <input type="range" min={WORDS.min} max={WORDS.max} step={WORDS.step} value={value} onChange={(e) => onChange(+e.target.value)} />
      <div className="slider-meta"><span>{WORDS.min}</span><b>{value} words · {label}</b><span>{WORDS.max}</span></div>
    </div>
  );
}

/* ---------------- Feed ---------------- */
const keyOf = (s) => `${s.sector}|${s.headline}`;
const fmtDate = () => new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const watchTerms = (profile) => (profile.watchlist || "").split(",").map((t) => t.trim()).filter((t) => t.length > 1);
const storyText = (s) => `${s.headline} ${s.tldr || ""} ${(s.what_happened || []).map((b) => b.text).join(" ")}`;

/** Plain-text / WhatsApp formatter used by Email, WhatsApp and Copy exports. */
function formatBrief(stories, profile, style) {
  const b = (t) => (style === "wa" ? `*${t}*` : t);
  const i = (t) => (style === "wa" ? `_${t}_` : t);
  const out = [b(`ExecBrief · ${fmtDate()}`) + ` (for ${profile.name.split(" ")[0]})`, ""];
  stories.forEach((s, n) => {
    out.push(b(`${n + 1}. ${s.headline}`), s.tldr || "");
    (s.what_happened || []).forEach((x) => out.push(`• ${x.text}`));
    out.push(`${i("Why it matters:")} ${s.why_it_matters}`);
    if (s.primary?.url) out.push(`Read: ${s.primary.url}`);
    out.push("");
  });
  out.push(i("AI-generated summaries of publisher headlines; verify at source. Not investment advice."));
  return out.join("\n");
}

function Feed({ profile, onEdit, onLogout }) {
  const [words, setWords] = useState(profile.words || WORDS.default);
  const [applied, setApplied] = useState(profile.words || WORDS.default);
  const [top, setTop] = useState(null);            // "For you" response (top 5 + tab metadata)
  const [secData, setSecData] = useState({});      // sector -> response, generated when the tab is first opened
  const [loading, setLoading] = useState({});      // view -> bool
  const [err, setErr] = useState("");
  const [stepIdx, setStepIdx] = useState(0);
  const [tab, setTab] = useState("For you");
  const [f, setF] = useState({ impact: "All", type: "All", sentiment: "All", q: "" });
  const [fb, setFb] = useState(() => load("eb_feedback", {}));
  const [saved, setSaved] = useState(() => load("eb_saved", {}));
  const [sel, setSel] = useState({});
  const [printing, setPrinting] = useState(null);
  const [prevVisit] = useState(() => load("eb_lastvisit", null));
  const [toast, setToast] = useState("");
  const watch = watchTerms(profile);

  useEffect(() => { save("eb_lastvisit", new Date().toISOString()); }, []);
  const flash = (t) => { setToast(t); setTimeout(() => setToast(""), 2400); };

  const call = async (payload) => {
    const r = await fetch("/api/digest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile, words: applied, ...payload }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "Failed");
    return j;
  };
  const withSteps = async (id, fn) => {
    setLoading((l) => ({ ...l, [id]: true })); setErr(""); setStepIdx(0);
    const timer = setInterval(() => setStepIdx((i) => Math.min(i + 1, STEPS.length - 1)), 1100);
    try { await fn(); } catch (e) { setErr(e.message); } finally { clearInterval(timer); setLoading((l) => ({ ...l, [id]: false })); }
  };
  const runTop = (refresh = false) => withSteps("top", async () => setTop(await call({ view: "top", refresh })));
  const loadSector = (sector, refresh = false) => {
    if (!refresh && secData[sector]) return;
    return withSteps(sector, async () => { const j = await call({ view: "sector", sector, refresh }); setSecData((d) => ({ ...d, [sector]: j })); });
  };
  useEffect(() => { setSecData({}); runTop(); if (tab !== "For you" && tab !== "Saved") loadSector(tab, true); }, [applied]); // eslint-disable-line
  const openTab = (t) => { setTab(t); if (t !== "For you" && t !== "Saved") loadSector(t); };
  const refresh = () => { setSecData({}); runTop(true); if (tab !== "For you" && tab !== "Saved") loadSector(tab, true); };

  const pass = (s) =>
    (f.impact === "All" || s.impact === f.impact) &&
    (f.type === "All" || s.story_type === f.type) &&
    (f.sentiment === "All" || s.sentiment === f.sentiment) &&
    (!f.q || storyText(s).toLowerCase().includes(f.q.toLowerCase()));
  const topStories = (top?.stories || []).filter(pass);
  const shown = secData[tab];
  const current = tab === "For you" ? top : shown;   // response behind the visible tab (for banners/footer)
  const busy = tab === "For you" ? loading.top : loading[tab];
  const savedList = Object.values(saved).filter(pass);
  const minutes = (list) => Math.max(1, Math.round(list.reduce((n, s) => n + storyText(s).split(/\s+/).length + (s.why_it_matters || "").split(/\s+/).length, 0) / 220));

  const vote = (s, v) => {
    const next = { ...fb, [keyOf(s)]: v };
    setFb(next); save("eb_feedback", next);
    flash(v === 1 ? "Noted. We'll weight stories like this higher." : "Noted. We'll show fewer stories like this.");
  };
  const toggleSave = (s) => {
    const next = { ...saved };
    if (next[keyOf(s)]) delete next[keyOf(s)]; else next[keyOf(s)] = { ...s, savedAt: new Date().toISOString() };
    setSaved(next); save("eb_saved", next);
    flash(next[keyOf(s)] ? "Saved. Find it in the Saved tab." : "Removed from Saved.");
  };
  const toggleSel = (s) => { const n = { ...sel }; if (n[keyOf(s)]) delete n[keyOf(s)]; else n[keyOf(s)] = s; setSel(n); };
  const selectAll = (list) => { const n = { ...sel }; list.forEach((s) => (n[keyOf(s)] = s)); setSel(n); };
  const picked = Object.values(sel);

  // ---- Exports ----
  const exportPDF = () => {
    setPrinting(picked);
    const old = document.title;
    document.title = `ExecBrief_${new Date().toISOString().slice(0, 10)}`;
    setTimeout(() => { window.print(); document.title = old; setPrinting(null); }, 150);
  };
  const exportEmail = () => {
    let body = formatBrief(picked, profile, "plain");
    if (body.length > 1800) body = formatBrief(picked.map((s) => ({ ...s, what_happened: [] })), profile, "plain"); // mail clients cap URL length
    window.location.href = `mailto:?subject=${encodeURIComponent(`ExecBrief · ${fmtDate()} · ${picked.length} stories`)}&body=${encodeURIComponent(body)}`;
  };
  const exportWA = () => window.open(`https://wa.me/?text=${encodeURIComponent(formatBrief(picked, profile, "wa"))}`, "_blank", "noopener");
  const exportCopy = async () => {
    try { await navigator.clipboard.writeText(formatBrief(picked, profile, "wa")); flash(`${picked.length} stories copied. Paste into Slack, Teams or WhatsApp.`); }
    catch { flash("Copy failed: clipboard blocked by the browser"); }
  };

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const card = (s, rank) => <Story key={keyOf(s)} s={s} rank={rank} vote={vote} fb={fb} watch={watch} prevVisit={prevVisit}
    saved={!!saved[keyOf(s)]} onSave={() => toggleSave(s)} selected={!!sel[keyOf(s)]} onSelect={() => toggleSel(s)} />;

  return (
    <div className="feed">
      <header className="top no-print">
        <div className="logo small">Exec<span>Brief</span></div>
        <div className="top-actions"><button className="btn ghost sm" onClick={onEdit}>Edit profile</button><button className="btn ghost sm" onClick={onLogout}>Log out</button></div>
      </header>

      <section className="hello no-print">
        <div>
          <h1>{greet}, {profile.name.split(" ")[0]}.</h1>
          <p className="muted">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · Brief for a {profile.role} in {profile.occupationSector}</p>
        </div>
        {top && !loading.top && <div className="readtime"><b>{minutes(topStories)} min</b><span>to read your top 5</span></div>}
      </section>

      {top && (
        <div className="funnel no-print">
          <div><b>{top.stats.articlesScanned}</b><span>articles scanned</span></div><i>→</i>
          <div><b>{top.stats.storyClusters}</b><span>unique stories</span></div><i>→</i>
          <div><b>{top.stats.storiesForYou}</b><span>in your sectors</span></div><i>→</i>
          <div><b>{top.stories.length}</b><span>must-reads</span></div>
          <div className="funnel-src">{top.stats.sources.length} sources · updated {ago(top.generatedAt)}{top.cached ? " (cached)" : ""}</div>
        </div>
      )}

      <div className="no-print">
        {top?.mode === "demo" && <div className="banner warn">Demo dataset: live feeds couldn&apos;t be reached from this server, so you&apos;re seeing <b>illustrative sample stories</b> (fictional companies, not real news). The pipeline and GPT prompt are the same as live mode.</div>}
        {current && current.aiMode === "extractive" && <div className="banner info">AI is offline (no API key configured), so summaries are extractive. Add GROQ_API_KEY (free) or OPENAI_API_KEY to enable GPT.</div>}
        {current && current.aiMode === "partial" && <div className="banner info">{current.note}</div>}
      </div>

      <section className="controls no-print">
        <div className="ctrl-len">
          <span className="ctrl-label">Summary length</span>
          <WordSlider value={words} onChange={setWords} />
          <button className="btn primary sm" disabled={words === applied || busy} onClick={() => setApplied(words)}>Apply</button>
        </div>
        <div className="filters">
          <select value={f.impact} onChange={(e) => setF({ ...f, impact: e.target.value })}><option value="All">All impact</option><option>High</option><option>Medium</option><option>Low</option></select>
          <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="All">All story types</option>{STORY_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          <select value={f.sentiment} onChange={(e) => setF({ ...f, sentiment: e.target.value })}><option value="All">All sentiment</option><option>Positive</option><option>Negative</option><option>Neutral</option><option>Mixed</option></select>
          <input placeholder="Search brief…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          <button className="btn ghost sm" onClick={refresh} disabled={busy}>↻ Refresh</button>
        </div>
      </section>

      <nav className="tabs no-print">{["For you", ...(top?.sectors || profile.interests.map((s) => ({ sector: s }))).map((s) => s.sector), "Saved"].map((t) => {
        const meta = top?.sectors?.find((s) => s.sector === t);
        return (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => openTab(t)}>{t === "Saved" ? "★ Saved" : t}
            {t === "Saved" ? <em>{Object.keys(saved).length}</em> : meta ? <em>{secData[t] ? secData[t].stories.filter(pass).length : meta.count}</em> : null}</button>
        );
      })}</nav>

      <div className="no-print">
        {busy && tab !== "Saved" && <Pipeline idx={stepIdx} label={tab === "For you" ? "your top 5" : `your ${tab} brief`} />}
        {err && <div className="banner warn">Couldn&apos;t build your brief: {err} <button className="btn link" onClick={refresh}>Try again</button></div>}

        {top && !loading.top && tab === "For you" && (<>
          <div className="section-head"><h2>Your top 5 today</h2>{topStories.length > 0 && <button className="btn ghost sm" onClick={() => selectAll(topStories)}>☑ Select all 5 to export</button>}</div>
          {topStories.length ? topStories.map((s, i) => card(s, i + 1)) : <p className="muted">No stories match these filters.</p>}
          <div className="section-head"><h2>Your sectors</h2></div>
          <div className="pulse">{top.sectors.map((s) => (
            <button key={s.sector} className="pulse-card" onClick={() => openTab(s.sector)}>
              <b>{s.sector}</b>
              <span>{secData[s.sector]?.sector_pulse || (s.lead ? `Lead story: ${s.lead}` : "No major stories in this window.")}</span>
              <em>{s.count} stories · {secData[s.sector] ? "open" : "generate brief"} →</em>
            </button>
          ))}</div>
        </>)}

        {shown && !loading[tab] && (<>
          <div className="section-head"><h2>{tab}</h2>{shown.stories.filter(pass).length > 0 && <button className="btn ghost sm" onClick={() => selectAll(shown.stories.filter(pass))}>☑ Select all to export</button>}</div>
          {shown.sector_pulse && <p className="pulse-line">{shown.sector_pulse}</p>}
          {shown.stories.filter(pass).map((s) => card(s))}
          {!shown.stories.filter(pass).length && <p className="muted">No stories match these filters.</p>}
        </>)}

        {tab === "Saved" && (<>
          <div className="section-head"><h2>Saved for later</h2>{savedList.length > 0 && <button className="btn ghost sm" onClick={() => selectAll(savedList)}>☑ Select all to export</button>}</div>
          {savedList.length ? savedList.sort((a, b) => (b.savedAt > a.savedAt ? 1 : -1)).map((s) => card(s)) : <p className="muted">Nothing saved yet. Tap ☆ Save on any story to keep it here; saved stories stay on this device.</p>}
        </>)}

        {current && !busy && <footer className="foot">Summaries are AI-generated from publisher headlines and descriptions; verify facts at the linked source before acting on them. Not investment advice.
          {current.llm && current.aiMode === "gpt" ? ` · ${current.llm.model} via ${current.llm.provider}` : ""}{current.stats.tokens ? ` · ${current.stats.tokens.total_tokens || (current.stats.tokens.prompt_tokens + current.stats.tokens.completion_tokens)} tokens` : ""} · {(current.stats.latencyMs / 1000).toFixed(1)}s</footer>}
      </div>

      {picked.length > 0 && (
        <div className="exportbar no-print">
          <span><b>{picked.length}</b> selected</span>
          <button onClick={exportPDF}>⬇ PDF</button>
          <button onClick={exportEmail}>✉ Email</button>
          <button onClick={exportWA}>WhatsApp</button>
          <button onClick={exportCopy}>Copy</button>
          <button className="x" onClick={() => setSel({})} aria-label="Clear selection">✕</button>
        </div>
      )}
      {printing && <PrintBrief stories={printing} profile={profile} watch={watch} />}
      {toast && <div className="toast no-print">{toast}</div>}
    </div>
  );
}

function Pipeline({ idx, label }) {
  const steps = [...STEPS.slice(0, -1), `GPT is writing ${label}`];
  return (
    <div className="pipeline">{steps.map((s, i) => (
      <div key={s} className={i < idx ? "done" : i === idx ? "now" : ""}><span>{i < idx ? "✓" : i + 1}</span>{s}</div>
    ))}</div>
  );
}

/** Renders text with GPT highlights (bold) and the reader's watchlist terms (marker). */
function Hl({ text = "", phrases = [], watch = [] }) {
  const terms = [...phrases, ...watch].filter(Boolean).sort((a, b) => b.length - a.length);
  if (!terms.length) return text;
  const esc = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${esc.join("|")})`, "gi"));
  return parts.map((p, i) => {
    const lw = p.toLowerCase();
    if (watch.some((w) => w.toLowerCase() === lw)) return <mark key={i} className="watch">{p}</mark>;
    if (phrases.some((w) => w.toLowerCase() === lw)) return <strong key={i} className="hl">{p}</strong>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

function Cites({ refs = [], links }) {
  return refs.map((r) => links[r - 1] && (
    <a key={r} className="cite" href={links[r - 1].url} target="_blank" rel="noreferrer" title={`${links[r - 1].source}: ${links[r - 1].title}`}>{r}</a>
  ));
}

function Story({ s, rank, vote, fb, watch, prevVisit, saved, onSave, selected, onSelect }) {
  const [open, setOpen] = useState(false);
  const k = keyOf(s);
  const all = `${storyText(s)} ${(s.links || []).map((l) => l.title).join(" ")}`.toLowerCase();
  const watchHit = watch.find((w) => all.includes(w.toLowerCase()));
  const isNew = prevVisit && s.latest > prevVisit;
  const others = (s.links || []).length - 1;
  return (
    <article className={`story ${selected ? "sel" : ""}`}>
      <div className="story-meta">
        {rank && <span className="rank">{rank}</span>}
        <span className={`pill imp-${s.impact}`}>{s.impact} impact</span>
        <span className="pill">{s.story_type}</span>
        <span className={`pill sent-${s.sentiment}`}>{s.sentiment}</span>
        <span className="pill ghost">{s.sector}</span>
        {isNew && <span className="pill new">New since last visit</span>}
        {s.developing && <span className="pill dev">Developing</span>}
        {watchHit && <span className="pill watchpill">Watchlist: {watchHit}</span>}
        {s.confidence === "low" && <span className="pill warn">Low confidence</span>}
        <label className="selbox" title="Select for export"><input type="checkbox" checked={selected} onChange={onSelect} />Select</label>
      </div>
      <h3><Hl text={s.headline} watch={watch} /></h3>
      {s.tldr && <p className="tldr"><span>TL;DR</span><Hl text={s.tldr} phrases={s.highlights} watch={watch} /></p>}
      {s.what_happened?.length > 0 && (<>
        <div className="label">What happened</div>
        <ul className="wh">{s.what_happened.map((b, i) => <li key={i}><Hl text={b.text} phrases={s.highlights} watch={watch} /><Cites refs={b.refs} links={s.links} /></li>)}</ul>
      </>)}
      <div className="why"><b>Why it matters to you <i>Analysis</i></b>{s.why_it_matters}</div>
      {s.what_to_watch?.length > 0 && <div className="watchnext"><b>What to watch</b>{s.what_to_watch.map((w, i) => <span key={i}>{w}</span>)}</div>}
      <div className="story-foot">
        <div className="readrow">
          {s.primary && <a className="readfull" href={s.primary.url} target="_blank" rel="noreferrer">Read full story on {s.primary.source.replace(" (sample)", "")}{s.primary.paywalled ? " 🔒" : ""} →</a>}
          <button className="btn link" onClick={() => setOpen(!open)}>{others > 0 ? `+${others} more outlet${others > 1 ? "s" : ""}` : "Source details"} · {ago(s.latest)} {open ? "▴" : "▾"}</button>
        </div>
        <div className="votes">
          <button className={saved ? "on" : ""} onClick={onSave} aria-label="Save for later">{saved ? "★ Saved" : "☆ Save"}</button>
          <button className={fb[k] === 1 ? "on" : ""} onClick={() => vote(s, 1)} aria-label="Useful">👍</button>
          <button className={fb[k] === -1 ? "on" : ""} onClick={() => vote(s, -1)} aria-label="Not useful">👎</button>
        </div>
      </div>
      {open && <ul className="links">{s.links.map((l) => (
        <li key={l.ref}><span className="cite static">{l.ref}</span><a href={l.url} target="_blank" rel="noreferrer"><b>{l.source}{l.paywalled ? " 🔒" : ""}</b> {l.title}</a><em>{ago(l.publishedAt)}</em></li>
      ))}<li className="fine">🔒 = this outlet often requires a subscription.</li></ul>}
    </article>
  );
}

/** Print-only one-page brief, used for "Download PDF" (browser's Save as PDF). */
function PrintBrief({ stories, profile, watch }) {
  return (
    <div className="print-area">
      <div className="p-head">
        <div className="logo small">Exec<span>Brief</span></div>
        <div>Prepared for <b>{profile.name}</b> · {profile.role}, {profile.occupationSector} · {fmtDate()}</div>
      </div>
      {stories.map((s, n) => (
        <div className="p-story" key={keyOf(s)}>
          <div className="p-meta">{n + 1}. {s.sector} · {s.impact} impact · {s.story_type}</div>
          <h3>{s.headline}</h3>
          {s.tldr && <p className="tldr"><span>TL;DR</span><Hl text={s.tldr} phrases={s.highlights} watch={watch} /></p>}
          <ul className="wh">{(s.what_happened || []).map((b, i) => <li key={i}><Hl text={b.text} phrases={s.highlights} watch={watch} /> {b.refs?.length ? <sup>[{b.refs.join(",")}]</sup> : null}</li>)}</ul>
          <p className="p-why"><b>Why it matters (analysis):</b> {s.why_it_matters}</p>
          <ol className="p-src">{(s.links || []).map((l) => <li key={l.ref}>{l.source}: {l.title}. <span>{l.url}</span></li>)}</ol>
        </div>
      ))}
      <p className="p-foot">AI-generated summaries of publisher headlines and descriptions; verify facts at the linked sources. Not investment advice.</p>
    </div>
  );
}

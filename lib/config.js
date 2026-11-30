// Central product configuration — sources, sectors, limits.
// Changing a source or sector here is the only edit needed to extend coverage.

// Whitelisted, reputed Indian business publishers (RSS). Tier = editorial credibility weight used in ranking.
export const SOURCES = [
  { name: "Mint", tier: 1, feeds: [
    "https://www.livemint.com/rss/companies",
    "https://www.livemint.com/rss/markets",
    "https://www.livemint.com/rss/industry",
    "https://www.livemint.com/rss/economy",
    "https://www.livemint.com/rss/technology",
  ]},
  { name: "The Hindu", tier: 1, feeds: [
    "https://www.thehindu.com/business/feeder/default.rss",
    "https://www.thehindu.com/business/Economy/feeder/default.rss",
    "https://www.thehindu.com/business/Industry/feeder/default.rss",
  ]},
  { name: "Hindu BusinessLine", tier: 1, feeds: [
    "https://www.thehindubusinessline.com/feeder/default.rss",
  ]},
  { name: "The Economic Times", tier: 1, feeds: [
    "https://economictimes.indiatimes.com/rssfeedstopstories.cms",
    "https://economictimes.indiatimes.com/industry/rssfeeds/13352306.cms",
    "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
    "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms",
  ]},
  { name: "Times of India", tier: 2, feeds: [
    "https://timesofindia.indiatimes.com/rssfeeds/1898055.cms",
  ]},
  { name: "Business Standard", tier: 1, feeds: [
    "https://www.business-standard.com/rss/home_page_top_stories.rss",
    "https://www.business-standard.com/rss/companies-101.rss",
  ]},
  { name: "Moneycontrol", tier: 2, feeds: [
    "https://www.moneycontrol.com/rss/business.xml",
  ]},
];

// Outlets that commonly put business stories behind a paywall (shown with a lock icon; we still link out).
export const PAYWALLED = ["Mint", "Business Standard"];

// Sector taxonomy with keyword rules (MVP classifier; v2 = embedding classifier).
export const SECTORS = {
  "Automotive": ["auto", "automobile", "car ", "cars", "suv", "ev ", "evs", "electric vehicle", "two-wheeler", "maruti", "tata motors", "mahindra", "hyundai", "bajaj auto", "hero motocorp", "tvs motor", "ola electric", "ather", "vehicle", "tyre", "toyota", "kia", "dealers"],
  "Pharma & Healthcare": ["pharma", "drug", "usfda", "fda", "hospital", "healthcare", "health", "vaccine", "sun pharma", "cipla", "dr reddy", "lupin", "biocon", "medical", "apollo", "generic", "api ", "clinical", "cdsco", "diagnostic"],
  "Retail & Consumer": ["retail", "fmcg", "consumer", "e-commerce", "ecommerce", "quick commerce", "zepto", "blinkit", "swiggy", "zomato", "flipkart", "amazon", "dmart", "reliance retail", "hul", "hindustan unilever", "itc", "nestle", "dabur", "festive", "apparel", "d2c", "brand"],
  "BFSI": ["bank", "rbi", "sebi", "nbfc", "loan", "credit", "insurance", "irdai", "mutual fund", "fintech", "upi", "repo", "hdfc", "icici", "sbi", "kotak", "axis bank", "bajaj finance", "deposit", "lending", "npa", "ipo", "payments"],
  "Technology & Telecom": ["tech", "software", " it ", "infosys", "tcs", "wipro", "hcl", "ai ", "artificial intelligence", "startup", "semiconductor", "chip", "telecom", "jio", "airtel", "vodafone idea", "5g", "data centre", "data center", "saas", "cyber", "infotech", "it services", "cloud", "digital"],
  "Energy & Power": ["oil", "gas", "crude", "power", "energy", "solar", "renewable", "coal", "ongc", "ntpc", "adani green", "petrol", "diesel", "electricity", "battery", "hydrogen", "opec", "lng", "refinery"],
  "Infra & Real Estate": ["infra", "infrastructure", "real estate", "housing", "realty", "dlf", "godrej properties", "cement", "ultratech", "road", "highway", "nhai", "railway", "airport", "port", "metro", "construction", "steel", "l&t", "larsen"],
  "Economy & Policy": ["gdp", "inflation", "cpi", "budget", "gst", "tax", "fiscal", "tariff", "trade deal", "exports", "imports", "rupee", "forex", "monetary policy", "finance ministry", "government", "policy", "pli", "niti aayog", "economy"],
};

export const SECTOR_LIST = Object.keys(SECTORS);

// Signals that a story is decision-relevant for executives.
export const IMPACT_TERMS = ["rbi", "sebi", "policy", "ban", "tariff", "acquisition", "acquire", "merger", "stake", "results", "q1", "q2", "q3", "q4", "profit", "loss", "revenue", "crore", "billion", "ipo", "layoff", "ceo", "resigns", "appoints", "guidance", "regulation", "rate cut", "rate hike", "approval", "deal", "launch", "plant", "investment", "fund"];

export const STORY_TYPES = ["Policy & Regulation", "Earnings", "Deal / M&A", "Funding & IPO", "Leadership", "Markets", "Operations & Launches", "Other"];

// Word-count control (per story summary).
export const WORDS = { min: 30, max: 150, step: 10, default: 60 };

export const LIMITS = {
  storiesPerSector: 4,      // clusters sent to GPT per sector
  topStories: 5,            // "Your top 5" brief
  maxSectors: 6,            // cap per request to bound cost/latency
  windowHours: 36,          // freshness window
  feedTimeoutMs: 6000,
};

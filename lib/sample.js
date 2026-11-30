// ILLUSTRATIVE DEMO DATA — used only when live RSS feeds are unreachable.
// Companies are fictional; stories are not real news. The UI labels this mode clearly.
const S = (source, tier, url, title, description) => ({ source: `${source} (sample)`, tier, url, title, description });
const MINT = ["Mint", 1, "https://www.livemint.com"], HINDU = ["The Hindu", 1, "https://www.thehindu.com"],
  ET = ["The Economic Times", 1, "https://economictimes.indiatimes.com"], TOI = ["Times of India", 2, "https://timesofindia.indiatimes.com"],
  BS = ["Business Standard", 1, "https://www.business-standard.com"], BL = ["Hindu BusinessLine", 1, "https://www.thehindubusinessline.com"];

export const SAMPLE_ARTICLES = [
  // Automotive — one story covered by 3 outlets (tests clustering)
  S(...MINT, "Northstar Motors to invest ₹4,200 crore in new EV plant in Tamil Nadu", "Northstar Motors said it will invest ₹4,200 crore over five years in an electric vehicle plant near Hosur with annual capacity of 1.5 lakh units, creating about 3,000 jobs."),
  S(...ET, "Northstar Motors announces ₹4,200 crore EV plant investment in Tamil Nadu", "The carmaker's Hosur EV plant will start production in 2028; the company targets 25% of its sales from electric vehicles by 2030."),
  S(...HINDU, "Tamil Nadu signs MoU with Northstar Motors for EV plant", "The state government signed an MoU with Northstar Motors for an electric vehicle plant; officials said incentives under the state EV policy will apply."),
  S(...BS, "Passenger vehicle dispatches rise 6% in November on festive demand", "Passenger vehicle wholesales rose 6% year-on-year in November, led by SUVs, while entry-level car sales declined 3%, industry body data showed."),
  S(...TOI, "Two-wheeler sales grow 11% as rural demand improves", "Two-wheeler registrations grew 11% in November, with dealers citing better rural demand after a good monsoon and lower financing rates."),
  S(...BL, "Auto component makers flag rare-earth magnet supply concerns", "Component suppliers said shortages of rare-earth magnets could affect EV motor production in Q4 if supplies do not normalise."),

  // Pharma
  S(...MINT, "Vedant Pharma gets USFDA nod for generic diabetes drug", "Vedant Pharma received final USFDA approval for a generic version of a diabetes drug with US market size of about $380 million."),
  S(...ET, "Vedant Pharma shares rise after USFDA approval for diabetes generic", "Shares of Vedant Pharma rose 4% after the company said it received USFDA approval for a generic diabetes medicine."),
  S(...HINDU, "CDSCO tightens rules on cough syrup exports", "The drug regulator made testing at government-approved labs mandatory for all cough syrup export batches from January 1."),
  S(...BS, "Hospital chain Medisure plans 1,200 new beds by FY28", "Medisure Hospitals said it will add 1,200 beds across five cities by FY28 with capex of ₹2,000 crore funded through internal accruals and debt."),
  S(...BL, "Pharma exports grow 8% in first half of FY27", "Pharmaceutical exports rose 8% to $15.2 billion in April-September, led by shipments to the US and Africa, export council data showed."),

  // Retail & Consumer
  S(...ET, "Quick commerce firm Dashkart raises $300 million at $5 billion valuation", "Dashkart raised $300 million led by global investors and plans to double its dark-store network to 1,600 by next December."),
  S(...MINT, "Dashkart raises $300 million, valuation touches $5 billion", "The funding will be used for dark-store expansion and private labels; the company said it is targeting EBITDA breakeven in FY28."),
  S(...TOI, "Dashkart funding: quick commerce startup to expand to 40 new cities", "Dashkart said the new capital will take its service to 40 more cities including Tier-2 markets."),
  S(...HINDU, "FMCG volume growth recovers to 5% in rural markets", "Rural FMCG volumes grew 5% in the September quarter versus 2% in urban areas, according to a market research firm."),
  S(...BS, "Apparel retailers report 14% festive sales growth", "Organised apparel retailers reported 14% same-store sales growth during the festive period, driven by value fashion formats."),

  // BFSI
  S(...MINT, "RBI keeps repo rate unchanged at 5.25%, shifts stance to neutral", "The Monetary Policy Committee kept the repo rate at 5.25% and changed its stance to neutral, citing easing inflation and steady growth."),
  S(...ET, "RBI policy: repo rate held at 5.25%, stance changed to neutral", "The RBI Governor said the central bank will remain data-dependent; GDP growth forecast for FY27 retained at 6.8%."),
  S(...HINDU, "RBI holds repo at 5.25%; GDP forecast unchanged at 6.8%", "The central bank retained its CPI inflation projection at 3.9% for FY27 and kept the repo rate steady."),
  S(...BS, "RBI repo rate decision: banks say loan rates unlikely to change", "Bankers said lending rates are unlikely to change in the near term after the RBI kept the repo rate at 5.25%."),
  S(...BL, "SEBI proposes tighter norms for SME IPOs", "SEBI proposed a minimum application size increase and stricter disclosure for SME IPOs after concerns about speculative trading."),
  S(...TOI, "UPI transactions cross 20 billion in November", "UPI recorded 20.3 billion transactions worth ₹26 lakh crore in November, NPCI data showed."),

  // Tech & Telecom
  S(...ET, "Kaveri Infotech wins $1.1 billion multi-year deal from European bank", "Kaveri Infotech signed a seven-year $1.1 billion contract to run cloud and AI operations for a European bank."),
  S(...MINT, "Kaveri Infotech bags $1.1 billion deal, its largest this year", "The IT services firm said the deal includes AI-led automation of back-office operations and will add revenue from Q1 FY28."),
  S(...BS, "Telecom operators seek tariff floor from TRAI", "Industry body COAI asked TRAI to consider a floor price for mobile tariffs, citing high 5G investment costs."),
  S(...HINDU, "Government approves second semiconductor ATMP unit in Gujarat", "The Cabinet approved a ₹7,600 crore chip assembly and testing unit in Gujarat under the India Semiconductor Mission."),
  S(...TOI, "IT firms slow fresher hiring as AI tools change project staffing", "Large IT services firms hired 18% fewer freshers in H1 FY27, with executives citing AI-driven productivity gains."),

  // Energy
  S(...BL, "Crude oil falls below $65 on weak global demand outlook", "Brent crude fell below $65 a barrel, which analysts said could ease India's import bill and fuel subsidy pressure."),
  S(...ET, "Suryodaya Energy commissions 1.2 GW solar park in Rajasthan", "Suryodaya Energy commissioned a 1.2 GW solar project in Rajasthan, taking its operational renewable capacity to 9 GW."),
  S(...MINT, "India's power demand hits November record as winter sets in", "Peak power demand touched 214 GW in November, a record for the month, according to grid operator data."),
  S(...BS, "Government extends battery storage viability gap funding scheme", "The power ministry extended VGF support for 30 GWh of battery energy storage projects to FY28."),

  // Infra & Real Estate
  S(...HINDU, "Housing sales in top 7 cities fall 5% in Q3 as prices rise", "Housing sales declined 5% year-on-year in July-September while average prices rose 9%, a property consultant said."),
  S(...ET, "Cement prices rise ₹10-15 per bag in south India", "Cement makers raised prices by ₹10-15 per bag in southern markets citing higher fuel costs and improving demand."),
  S(...MINT, "NHAI to monetise 1,500 km of highways through InvIT route", "NHAI plans to monetise 1,500 km of highways via InvITs this fiscal to raise about ₹30,000 crore."),
  S(...BS, "Steel imports from China rise 20%; industry seeks safeguard duty extension", "Steel producers asked the government to extend safeguard duty as imports from China rose 20% in H1."),

  // Economy & Policy
  S(...MINT, "India's Q2 GDP growth comes in at 7.1%", "India's GDP grew 7.1% in the July-September quarter, led by manufacturing and services, official data showed."),
  S(...ET, "GDP grows 7.1% in Q2 FY27, beats estimates", "Economists had expected 6.7% growth; gross value added rose 6.9%."),
  S(...HINDU, "GST council to consider rate rationalisation for 40 items", "The GST council will discuss lower rates on 40 items including packaged foods and some consumer durables at its next meeting."),
  S(...BS, "Rupee strengthens to 84.6 against dollar on foreign inflows", "The rupee gained 0.4% to 84.6 per dollar as foreign portfolio investors bought Indian equities."),
  S(...TOI, "India and EU close in on trade deal, say officials", "Officials said negotiators have closed most chapters of the India-EU trade agreement, with automobiles and wine tariffs still under discussion."),
  S(...BL, "Exports rise 7% in October; trade deficit narrows", "Merchandise exports rose 7% to $38 billion in October while the trade deficit narrowed to $21 billion."),
];

// A made-up workspace. Only the tests use it.

const workspace = {
  profile: {
    tagline: "B2B last-mile delivery software",
    description: "Greenleaf helps mid-sized retailers and distributors in India run faster, cheaper last-mile deliveries with route optimisation, driver apps and real-time customer tracking.",
    marketPosition: 72,
    facts: { Industry: "Logistics SaaS", Founded: "2019", "Team size": "25 to 50", Headquarters: "Pune, India" },
    products: [
      { name: "Route Optimiser", note: "Plans dispatch routes automatically", price: "From Rs 8,000/mo" },
      { name: "Driver App", note: "Proof of delivery and navigation", price: "From Rs 300/driver" },
      { name: "Customer Tracking", note: "Live ETA links for end customers", price: "Included" },
    ],
    idealCustomer: "Operations and supply-chain heads at retailers and distributors with 11 to 50 delivery vehicles.",
    regions: ["India", "Europe"],
    segments: ["11 to 50 vehicles", "Retail", "FMCG distribution"],
    goals: ["Reach Rs 5 Cr ARR this year", "Expand into the Middle East", "Cut churn below 3% a month"],
    challenges: ["Larger rivals discount aggressively", "Long sales cycles with retailers", "Low brand awareness outside India"],
    positioning: ["Built for Indian road and address realities", "Live in 2 weeks, not 2 quarters", "Priced for mid-sized fleets"],
    keywords: ["route optimisation", "last-mile delivery", "delivery tracking", "driver app", "fleet software", "proof of delivery"],
  },
  comparison: {
    names: ["Greenleaf (You)", "Acme Logistics", "RouteWise", "Dropzy"],
    rows: [
      { label: "Starting price", cells: ["Rs 8,000/mo", "Rs 6,500/mo", "Rs 9,000/mo", "Custom quote"] },
      { label: "Team size", cells: ["25 to 50", "200+", "80", "45"] },
      { label: "Route optimisation", cells: [true, true, true, true] },
      { label: "Live customer tracking", cells: [true, true, true, false] },
      { label: "Open API", cells: [false, true, true, false] },
      { label: "Middle East coverage", cells: [false, false, false, true] },
      { label: "Customer rating", cells: ["4.6 / 5", "4.2 / 5", "4.5 / 5", "4.0 / 5"] },
      { label: "Time to go live", cells: ["2 weeks", "6 weeks", "4 weeks", "3 weeks"] },
    ],
    win: ["Fastest time to go live, 2 weeks vs 3 to 6 for rivals", "Highest customer rating in the group at 4.6", "Strong value at mid-market pricing"],
    trail: ["No open API, offered by Acme and RouteWise", "No Middle East coverage while Dropzy expands there", "Smallest team, so slower feature delivery"],
  },
  team: [{ name: "Arjun Mehta", role: "Admin" }, { name: "Neha Rao", role: "Viewer" }],
};

const competitors = [
  {
    slug: "acme-logistics", name: "Acme Logistics", site: "acme-logistics.com", type: "Direct", summary: "Full-stack delivery platform with aggressive pricing and a large sales team.", price: "Rs 6,500", team: "200+", funding: "$40M", overlap: 82, threat: "High threat",
    detail: {
      stats: [
        { label: "Pricing from", value: "Rs 6,500/mo", note: "18% below you" },
        { label: "Team size", value: "200+", note: "8x your team" },
        { label: "Funding", value: "$40M", note: "Series B, 2024" },
        { label: "Monthly web traffic", value: "120K", note: "+22% in 90 days" },
      ],
      aiSummary: "Acme is your most direct rival. It targets the same mid-sized Indian retailers, competes mainly on price and sales reach, and is investing in live tracking. Its weak spot is onboarding: reviews mention 6-week setups and limited support after go-live.",
      strengths: ["Lowest entry price in the segment", "Large field sales team across 12 cities", "Open API and 40+ integrations"],
      weaknesses: ["Slow onboarding, about 6 weeks", "Support rated 3.4 / 5 on review sites", "No coverage outside India"],
      plans: [
        { name: "Starter", note: "Up to 10 vehicles", price: "Rs 6,500/mo" },
        { name: "Growth", note: "Up to 50 vehicles, API access", price: "Rs 18,000/mo" },
        { name: "Enterprise", note: "Unlimited, dedicated manager", price: "Custom" },
      ],
      recommendation: { title: "Do not match the price cut", text: "Compete on onboarding speed. Offer a 14-day pilot and a guaranteed 2-week go-live." },
      activity: [
        { text: "Cut Pro plan price by 15%", when: "2 hours ago", kind: "Pricing" },
        { text: "Announced live tracking beta", when: "5 days ago", kind: "Product" },
        { text: "Hired a new VP Sales from RouteWise", when: "2 weeks ago", kind: "Hiring" },
        { text: "Raised $40M Series B", when: "Mar 2024", kind: "Funding" },
      ],
    },
  },
  { slug: "routewise", name: "RouteWise", site: "routewise.io", type: "Direct", summary: "Route optimisation with strong driver tracking and an open API.", price: "Rs 9,000", team: "80", funding: "$14M", overlap: 76, threat: "High threat" },
  { slug: "dropzy", name: "Dropzy", site: "dropzy.ae", type: "Direct", summary: "Gulf-focused last-mile startup now expanding into India.", price: "Custom", team: "45", funding: "$6M", overlap: 61, threat: "Medium threat" },
  { slug: "shipfast", name: "ShipFast", site: "shipfast.com", type: "International", summary: "US delivery management suite aimed at enterprise retailers.", price: "$499", team: "300+", funding: "$82M", overlap: 48, threat: "Medium threat" },
  { slug: "quickhaul", name: "QuickHaul", site: "quickhaul.in", type: "Direct", summary: "Vetted driver marketplace with built-in routing.", price: "Per trip", team: "60", funding: "$9M", overlap: 55, threat: "Medium threat" },
  { slug: "fleetnest", name: "FleetNest", site: "fleetnest.io", type: "Indirect", summary: "General fleet management with basic delivery features.", price: "Rs 4,000", team: "120", funding: "$20M", overlap: 39, threat: "Low threat" },
];

const insights = [
  { type: "Threat", title: "Respond to Acme’s 15% price cut", text: "Acme now undercuts you by 18% on entry pricing and is targeting your core retail segment. Matching the discount would cut your margin by about 9%.", evidence: ["Acme price change", "3 lost-deal reviews"], impact: "High", effort: "Low" },
  { type: "Opportunity", title: "Enter Dubai before Dropzy scales", text: "Dropzy is hiring locally, but only 1 of 6 competitors there offers route optimisation. Your product already supports Arabic addresses.", evidence: ["Dropzy expansion", "Market gap"], impact: "High", effort: "Medium" },
  { type: "Opportunity", title: "Ship an open API this quarter", text: "Acme and RouteWise both offer one and it appears in 7 of 10 competitor comparisons. It is your biggest feature gap.", evidence: ["Feature gap", "Buyer reviews"], impact: "Medium", effort: "High" },
  { type: "Quick win", title: "Publish a 2-week go-live guarantee", text: "Rivals take 3 to 6 weeks to go live. A public guarantee turns your onboarding speed into a headline benefit.", evidence: ["Onboarding data", "Review sentiment"], impact: "Medium", effort: "Low" },
];

const everyone = competitors.map((c) => c.name);

const agents = [
  {
    name: "Acme pricing watcher", tracks: ["Pricing"], competitors: ["Acme Logistics"], frequency: "Daily", active: true, lastAlert: "2h ago",
    detail: {
      checks: 30, lastCheck: "2 hours ago", nextCheck: "Tomorrow, 9:00",
      // [day, price] over the last 30 days
      chart: { title: "Acme Pro plan price (Rs per month)", change: "Down 15%", axis: ["Nov 12", "Nov 22", "Dec 2", "Dec 12"], points: [[0, 7650], [25.3, 7650], [25.7, 6500], [30, 6500]] },
      history: [
        { tag: "Price drop", text: "Pro plan dropped from Rs 7,650 to Rs 6,500", when: "Today, 9:02" },
        { tag: "New plan", text: "New Growth plan added at Rs 18,000", when: "Nov 28" },
        { tag: "Plan change", text: "Starter plan limit raised to 10 vehicles", when: "Nov 19" },
        { tag: "Promotion", text: "Launched a 20% annual discount", when: "Nov 6" },
      ],
      take: { title: "Acme is chasing volume", text: "Its price cut follows a new sales push. Expect more discounts before year end." },
    },
  },
  { name: "Launch radar", tracks: ["Launches"], competitors: everyone, frequency: "Daily", active: true, lastAlert: "1 day ago" },
  { name: "Funding tracker", tracks: ["Funding"], competitors: everyone, frequency: "Weekly", active: true, lastAlert: "4 days ago" },
  { name: "Hiring watcher", tracks: ["Hiring"], competitors: ["Acme Logistics", "RouteWise", "Dropzy"], frequency: "Weekly", active: false },
];

const reports = [
  {
    type: "Weekly", title: "Weekly report: Dec 8 to Dec 14", meta: "14 competitors  ·  6 changes  ·  3 new insights", date: "Sent today, 8:00",
    content: {
      kpis: [{ label: "Changes detected", value: "6" }, { label: "New insights", value: "3" }, { label: "Alerts sent", value: "4" }, { label: "Position score", value: "72/100" }],
      summary: "Acme cut its Pro plan by 15% and RouteWise launched live driver tracking. Both moves target your core retail segment. Dropzy keeps expanding in the Gulf. Your response should focus on onboarding speed, an open API and a Dubai entry plan.",
      activity: [{ name: "Acme Logistics", events: 9 }, { name: "RouteWise", events: 6 }, { name: "Dropzy", events: 5 }, { name: "ShipFast", events: 3 }, { name: "QuickHaul", events: 3 }],
      changes: [
        { tag: "Pricing", text: "Acme cut Pro plan from Rs 7,650 to Rs 6,500" },
        { tag: "Product", text: "RouteWise launched live driver tracking" },
        { tag: "Expansion", text: "Dropzy opened an office in Dubai" },
        { tag: "Funding", text: "ShipFast raised $12M Series A" },
      ],
      actions: ["Respond to Acme with a 14-day pilot, not a discount", "Add live tracking to the Q1 roadmap", "Draft a Dubai go-to-market plan before Dropzy scales"],
    },
  },
  { type: "Weekly", title: "Weekly report: Dec 1 to Dec 7", meta: "14 competitors  ·  9 changes  ·  4 new insights", date: "Dec 8", isRead: true },
  { type: "Monthly", title: "Monthly report: November", meta: "13 competitors  ·  31 changes  ·  11 insights", date: "Dec 1", isRead: true },
  { type: "Weekly", title: "Weekly report: Nov 24 to Nov 30", meta: "13 competitors  ·  5 changes  ·  2 new insights", date: "Dec 1", isRead: true },
  { type: "Custom", title: "Custom: Dubai market entry brief", meta: "3 competitors  ·  Market overview", date: "Nov 26", isRead: true },
  { type: "Weekly", title: "Weekly report: Nov 17 to Nov 23", meta: "12 competitors  ·  7 changes  ·  3 new insights", date: "Nov 24", isRead: true },
];

const alerts = [
  { day: "TODAY", time: "2h ago", title: "Acme cut its Pro plan by 15%", agent: "Acme pricing watcher", tag: "Pricing", competitor: "Acme Logistics" },
  { day: "TODAY", time: "5h ago", title: "RouteWise launched live driver tracking", agent: "Launch radar", tag: "Product", competitor: "RouteWise" },
  { day: "YESTERDAY", time: "Yesterday", title: "ShipFast raised $12M Series A", agent: "Funding tracker", tag: "Funding", competitor: "ShipFast" },
  { day: "YESTERDAY", time: "Yesterday", title: "Dropzy opened 12 roles in Dubai", agent: "Hiring watcher", tag: "Growth", competitor: "Dropzy", isRead: true },
  { day: "EARLIER THIS WEEK", time: "Dec 10", title: "QuickHaul is hiring 8 sales roles in India", agent: "Launch radar", tag: "Growth", competitor: "QuickHaul", isRead: true },
];

const rows = (data) => ({ createMany: { data } });

/** Pass this to createAccount. The sample has 4 agents and 6 competitors, which needs Pro. */
export const sampleAccount = {
  company: "Greenleaf Logistics",
  website: "greenleaf.in",
  plan: "pro",
  workspace: { create: workspace },
  competitors: rows(competitors),
  insights: rows(insights),
  agents: rows(agents),
  reports: rows(reports),
  alerts: rows(alerts),
};

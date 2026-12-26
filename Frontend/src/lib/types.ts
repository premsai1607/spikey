// Shapes returned by the Backend.
export type Preferences = {
  reportEmail: boolean; reportInApp: boolean; reportSlack: boolean;
  alertEmail: boolean; alertPush: boolean; alertSlack: boolean; dailyDigest: boolean;
  agentAlerts: boolean; productUpdates: boolean;
  quietStart: string; quietEnd: string;
};
export type User = { id: number; name: string; email: string; company: string; website: string; plan: "free" | "pro" | "business"; addOns: string[]; isAdmin: boolean; isSuperAdmin: boolean; emailVerified: boolean; /** False for someone who only logs in with Google. */ hasPassword: boolean; /** Only admins have it. */ twoStep: boolean; recoveryCodesLeft: number; preferences: Preferences };
export type Me = User & { /** Name of the admin who is viewing this account. */ viewedBy: string | null };

export type Insight = { id: number; type: string; title: string; text: string; evidence: string[]; sources: string[]; impact: string; effort: string; done: boolean };
export type Alert = { id: number; day: string; time: string; title: string; agent: string; tag: string; competitor: string; slug: string | null; detail: string; source: string | null; isRead: boolean };
export type Dashboard = {
  competitors: { total: number; new: number };
  marketPosition: number | null;
  opportunities: { total: number; highImpact: number };
  alerts: { unread: number; needAction: number };
  activity: Alert[];
  actions: Insight[];
};

export type Business = {
  name: string; site: string; tagline: string; description: string;
  facts: Record<string, string>;
  products: { name: string; note: string; price: string }[];
  idealCustomer: string; regions: string[]; segments: string[];
  goals: string[]; challenges: string[]; strength: number;
  checklist: { text: string; done: boolean }[];
  positioning: string[]; keywords: string[]; sources: string[];
};
export type Answers = Partial<
  Record<"company" | "sells" | "price" | "different" | "website" | "idealCustomer" | "primaryCountry" | "cities" | "industry" | "knownCompetitors", string> &
  Record<"teamSize" | "yearsInBusiness" | "customerSizes" | "regions" | "channels" | "otherCountries" | "businessModel" | "expansion" | "goals" | "challenges" | "revenue" | "monitor" | "frequency", string[]>
>;

/** Research fields are null until the competitor has been analysed. */
export type Competitor = { id: number; slug: string; name: string; site: string; type: string; summary: string | null; price: string | null; team: string | null; funding: string | null; overlap: number | null; threat: string | null; sources: string[]; researchedAt: string | null };
/** `first` is the earliest number of the last 30 days, when there is more than one. */
export type SocialAccount = { id: string; name: string; unit: string; example: string; handle: string; url: string; latest: FollowerCount | null; first: FollowerCount | null };
type FollowerCount = { count: number; readAt: string };
export type CompetitorDetail = Competitor & {
  /** One per platform this server can read. */
  accounts: SocialAccount[];
  detail: null | {
    /** Only in the demo data. */
    stats?: { label: string; value: string; note: string }[];
    aiSummary: string; strengths: string[]; weaknesses: string[];
    plans: { name: string; note: string; price: string }[];
    recommendation: { title: string; text: string };
    activity: { text: string; when: string; kind: string }[];
  };
};
export type Comparison = { names: string[]; rows: { label: string; cells: (string | boolean)[] }[]; win: string[]; trail: string[] };

export type Agent = { id: number; name: string; tracks: string[]; competitors: string[]; frequency: string; active: boolean; lastAlert: string | null; lastError: string | null };
export type AgentDetail = Omit<Agent, "lastAlert"> & {
  checks: number; lastCheck: string; nextCheck: string;
  history: { tag: string; text: string; when: string; detail?: string; source?: string }[];
  /** Only in the demo data. */
  chart: null | { title: string; change: string; axis: string[]; points: [number, number][] };
  take: null | { title: string; text: string };
};
export type AgentList = { agents: Agent[]; /** Where followers can be counted. */ platforms: string[]; usage: { label: string; used: number; max: number | null }[] };

export type Report = { id: number; type: string; title: string; meta: string; date: string; isRead: boolean };
export type ReportDetail = Report & {
  content: null | {
    kpis: { label: string; value: string }[];
    summary: string;
    activity: { name: string; events: number }[];
    /** The demo data has no detail and source. */
    changes: { tag: string; text: string; detail?: string; source?: string | null }[];
    actions: string[];
  };
};

export type Quote = { planPrice: number; promo: { code: string; label: string; percent: number; months: number } | null; discount: number; today: number; monthly: number; /** Set when the first payment is only due later. */ startsAt: string | null; canPay: boolean; testMode: boolean; options: { id: string; name: string; note: string; price: number }[] };

export type ResearchJob = { id: number; kind: string; status: "running" | "done" | "failed"; step: number; progress: number; error: string | null };

export type CatalogPlan = { id: User["plan"]; price: number; competitors: number | null; agents: number; features: string[] };
export type AddOn = { id: string; name: string; note: string; price: number; once: boolean; agents: number };
export type Promo = { code: string; label: string; percent: number; months: number; plans: ("pro" | "business")[]; endsAt: string | null };
export type Catalog = { plans: (CatalogPlan & { salePrice: number })[]; addOns: AddOn[]; promo: Promo | null };

export type AdminPlan = CatalogPlan & { dailyCalls: number };
export type AdminAddOn = AddOn & { active: boolean };
export type AdminPromo = Promo & { maxUses: number | null; used: number; active: boolean; featured: boolean };
export type AdminCatalog = { plans: AdminPlan[]; addOns: AdminAddOn[]; promos: AdminPromo[] };
export type Subscription = { id: number; plan: "pro" | "business" | null; addOns: string[]; amount: number; months: number | null; paidCount: number; startsAt: string; paidUntil: string | null; renews: boolean; late: boolean };
export type Billing = {
  plan: User["plan"]; addOns: string[]; canBuy: ("pro" | "business")[]; canAddOn: boolean; canUsePromo: boolean; canPay: boolean; testMode: boolean;
  subscriptions: Subscription[]; orders: AdminOrder[];
};
export type AdminOrder = { id: number; plan: string | null; addOns: string[]; amount: number; promoCode: string | null; status: string; createdAt: string };
export type ContactMessage = { id: number; name: string; email: string; text: string; done: boolean; createdAt: string };
export type AdminLog = { id: number; action: string; detail: string; createdAt: string; targetUserId: number | null; email: string | null; admin: string };
type Account = { user: { name: string; email: string } };
export type AdminOverview = {
  users: { total: number; free: number; pro: number; business: number; new: number; suspended: number };
  research: { callsToday: number; runs: number; failed: number };
  failures: (Account & { id: number; kind: string; error: string | null; createdAt: string })[];
  orders: (AdminOrder & { user: { name: string; email: string } | null })[];
};
export type AdminUser = Pick<User, "id" | "name" | "email" | "company" | "plan" | "isAdmin"> & { suspended: boolean; createdAt: string; competitors: number; callsToday: number };
export type AdminAccount = Pick<User, "id" | "name" | "email" | "isSuperAdmin"> & { totpOn: boolean };
export type AdminUsers = { users: AdminUser[]; total: number; pages: number };
export type AdminUserDetail = Pick<User, "id" | "name" | "email" | "company" | "website" | "plan" | "addOns" | "isAdmin"> & {
  suspended: boolean; createdAt: string; callsToday: number;
  counts: { competitors: number; insights: number; agents: number };
  subscriptions: (Subscription & { status: string; test: boolean })[];
  orders: AdminOrder[];
  research: { id: number; kind: string; status: string; error: string | null; createdAt: string }[];
  history: AdminLog[];
};

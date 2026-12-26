import { withUserLock } from "../db/index.js";
import { update } from "../models/user.js";
import * as Workspace from "../models/workspace.js";
import * as validate from "../utils/validate.js";

const textAnswers = ["company", "sells", "price", "different", "idealCustomer", "primaryCountry", "cities", "industry", "knownCompetitors"];
const listAnswers = ["teamSize", "yearsInBusiness", "customerSizes", "regions", "channels", "otherCountries", "businessModel", "expansion", "goals", "challenges", "revenue", "monitor", "frequency"];

/** What the user typed wins over what the research found. */
export async function show(req, res) {
  const { profile, answers } = await Workspace.find(req.user.id);
  const pick = (answer, fallback) => (answer?.length ? answer : fallback);
  const { tagline = "", description = "", products = [], segments = [], positioning = [], keywords = [], sources = [] } = profile;
  const facts = { ...profile.facts, Industry: pick(answers.industry, profile.facts?.Industry), "Team size": pick(answers.teamSize?.[0], profile.facts?.["Team size"]) };
  const business = {
    name: req.user.company,
    site: req.user.website,
    tagline, description, products, segments, positioning, keywords, sources,
    facts: Object.fromEntries(Object.entries(facts).filter(([, value]) => value)),
    idealCustomer: pick(answers.idealCustomer, profile.idealCustomer ?? ""),
    regions: pick(answers.regions, profile.regions ?? []),
    goals: pick(answers.goals, profile.goals ?? []),
    challenges: pick(answers.challenges, profile.challenges ?? []),
  };
  const checklist = [
    { text: "Website added", done: Boolean(business.site) },
    { text: "Ideal customer described", done: Boolean(business.idealCustomer) },
    { text: "Goals added", done: business.goals.length > 0 },
    { text: "Challenges added", done: business.challenges.length > 0 },
    { text: "Pricing known", done: Boolean(answers.price) || products.some((p) => p.price) },
  ];
  res.json({ ...business, checklist, strength: (checklist.filter((c) => c.done).length / checklist.length) * 100 });
}

/** The name and website can also be changed in Settings, so the account's own copy counts. */
export const answers = async (req, res) => res.json({ ...(await Workspace.find(req.user.id)).answers, company: req.user.company, website: req.user.website });

/** Saves one onboarding step. Answers from other steps are kept. */
export async function saveAnswers(req, res) {
  const changes = {};
  if ("website" in req.body) changes.website = validate.site(req.body.website, "Website", { optional: true });
  for (const key of textAnswers) if (key in req.body) changes[key] = validate.text(req.body[key], key, { max: 2000, optional: true });
  for (const key of listAnswers) if (key in req.body) changes[key] = validate.list(req.body[key], key);
  const saved = await withUserLock(req.user.id, async (tx) => {
    const answers = { ...(await Workspace.find(req.user.id, tx)).answers, ...changes };
    await Workspace.update(req.user.id, { answers }, tx);
    const user = { ...("website" in changes && { website: changes.website }), ...(changes.company && { company: changes.company.slice(0, 200) }) };
    if (Object.keys(user).length) await update(req.user.id, user, tx);
    return answers;
  });
  res.json(saved);
}

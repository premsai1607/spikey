import { withUserLock } from "../db/index.js";
import * as Competitor from "../models/competitor.js";
import * as Workspace from "../models/workspace.js";
import { accountsOf, readAccounts } from "../services/followers.js";
import { limitsFor } from "../services/pricing.js";
import { found, HttpError } from "../utils/http-error.js";
import { slugOf } from "../utils/slug.js";
import * as validate from "../utils/validate.js";

export const list = async (req, res) => res.json(await Competitor.list(req.user.id));
export const compare = async (req, res) => res.json((await Workspace.find(req.user.id)).comparison);
export async function show(req, res) {
  const { social, ...competitor } = found(await Competitor.find(req.user.id, req.params.slug), "Competitor");
  res.json({ ...competitor, accounts: await accountsOf({ id: competitor.id, social }) });
}

export async function setSocial(req, res) {
  const changes = readAccounts(req.body);
  await withUserLock(req.user.id, async (tx) => {
    const { id, social } = found(await Competitor.find(req.user.id, req.params.slug, tx), "Competitor");
    await Competitor.update(req.user.id, id, { social: { ...social, ...changes } }, tx);
  });
  res.status(204).end();
}

export async function create(req, res) {
  const name = validate.text(req.body.name, "Company name", { max: 80 });
  const site = validate.site(req.body.site, "Website");
  const slug = slugOf(name);
  if (!slug) throw new HttpError(400, "Enter a different company name.");
  const competitor = await withUserLock(req.user.id, async (tx) => {
    if ((await Competitor.count(req.user.id, tx)) >= (await limitsFor(req.user, tx)).competitors) throw new HttpError(403, "You have reached your plan's competitor limit.");
    return Competitor.create(req.user.id, { name, site, slug }, tx);
  });
  res.status(201).json(competitor);
}

export async function remove(req, res) {
  found(await Competitor.remove(req.user.id, req.params.slug), "Competitor");
  res.status(204).end();
}

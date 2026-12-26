import { withUserLock } from "../db/index.js";
import * as Agent from "../models/agent.js";
import * as Competitor from "../models/competitor.js";
import { env } from "../config/env.js";
import { TOPICS } from "../services/agents.js";
import { FOLLOWERS, platformNames } from "../services/followers.js";
import { limitsFor } from "../services/pricing.js";
import { found, HttpError } from "../utils/http-error.js";
import * as validate from "../utils/validate.js";

/** Reads only the fields that were sent, so it serves both create and update. */
async function readAgent(body, userId) {
  const agent = {};
  if ("name" in body) agent.name = validate.text(body.name, "Agent name", { max: 80 });
  if ("tracks" in body) agent.tracks = validate.list(body.tracks, "what to track", { allowed: [...Object.keys(TOPICS), ...(platformNames().length ? [FOLLOWERS] : [])], min: 1 });
  if ("competitors" in body) agent.competitors = validate.list(body.competitors, "competitors", { allowed: await Competitor.names(userId), min: 1, max: 1000 });
  if ("active" in body) agent.active = validate.boolean(body.active, "active");
  return agent;
}

export async function list(req, res) {
  const { id } = req.user;
  const [limits, agents, competitors] = await Promise.all([limitsFor(req.user), Agent.list(id), Competitor.count(id)]);
  res.json({
    agents,
    /** Where followers can be counted. */
    platforms: platformNames(),
    usage: [
      { label: "AI agents", used: agents.length, max: limits.agents },
      // JSON has no Infinity, so an unlimited plan sends null.
      { label: "Competitors monitored", used: competitors, max: Number.isFinite(limits.competitors) ? limits.competitors : null },
    ],
  });
}

export async function show(req, res) {
  const agent = found(await Agent.find(req.user.id, req.params.id), "Agent");
  res.json(env.geminiKey ? agent : { ...agent, nextCheck: "Waiting", lastError: "Agents cannot run yet, because AI research is not set up on this server." });
}

export async function create(req, res) {
  const { name, tracks, competitors } = req.body;
  const agent = await readAgent({ name, tracks, competitors }, req.user.id);
  const { id } = await withUserLock(req.user.id, async (tx) => {
    if ((await Agent.count(req.user.id, tx)) >= (await limitsFor(req.user, tx)).agents) {
      throw new HttpError(403, req.user.plan === "free" ? "AI agents are part of the Pro plan. Upgrade from Plans and billing." : "You have reached your plan's agent limit. Add more agents from Plans and billing.");
    }
    return Agent.create(req.user.id, agent, tx);
  });
  res.status(201).json({ id });
}

export async function update(req, res) {
  const changes = await readAgent(req.body, req.user.id);
  if (!Object.keys(changes).length) throw new HttpError(400, "Nothing to change.");
  found(await Agent.update(req.user.id, req.params.id, changes), "Agent");
  res.status(204).end();
}

export async function remove(req, res) {
  found(await Agent.remove(req.user.id, req.params.id), "Agent");
  res.status(204).end();
}

import * as Job from "../models/research-job.js";
import { start } from "../services/research.js";
import { found, HttpError } from "../utils/http-error.js";
import * as validate from "../utils/validate.js";

/** The latest full run, or null. */
export const latest = async (req, res) => res.json(await Job.latest(req.user.id));
export const show = async (req, res) => res.json(found(await Job.find(req.user.id, req.params.id), "Research"));

export async function create(req, res) {
  const { kind, slug } = req.body;
  if (!["full", "insights", "competitor"].includes(kind)) throw new HttpError(400, "Unknown kind of research.");
  res.status(202).json(await start(req.user.id, { kind, slug: kind === "competitor" ? validate.text(slug, "Competitor") : undefined }));
}

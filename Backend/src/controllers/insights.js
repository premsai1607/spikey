import * as Insight from "../models/insight.js";
import { found } from "../utils/http-error.js";
import * as validate from "../utils/validate.js";

export const list = async (req, res) => res.json(await Insight.list(req.user.id));

export async function update(req, res) {
  const done = validate.boolean(req.body.done, "done");
  found(await Insight.setDone(req.user.id, req.params.id, done), "Insight");
  res.status(204).end();
}

import * as Report from "../models/report.js";
import { found } from "../utils/http-error.js";

export const list = async (req, res) => res.json(await Report.list(req.user.id));
export const show = async (req, res) => res.json(found(await Report.find(req.user.id, req.params.id), "Report"));

export async function markRead(req, res) {
  found(await Report.markRead(req.user.id, req.params.id), "Report");
  res.status(204).end();
}

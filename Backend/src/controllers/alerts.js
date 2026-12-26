import * as Alert from "../models/alert.js";

export const list = async (req, res) => res.json(await Alert.list(req.user.id));

export async function markAllRead(req, res) {
  await Alert.markAllRead(req.user.id);
  res.status(204).end();
}

import { env } from "../config/env.js";
import { prisma } from "../db/index.js";
import { limit } from "../middleware/rate-limit.js";
import { record } from "../models/admin.js";
import { canEmail, inBackground, sendContact } from "../services/email.js";
import { found } from "../utils/http-error.js";
import * as validate from "../utils/validate.js";

const PAGE = 50;

/** Open to everyone, so it is limited per visitor and in total. */
export async function create(req, res) {
  const data = { name: validate.text(req.body.name, "Your name", { max: 100 }), email: validate.email(req.body.email), text: validate.text(req.body.text, "Your message", { max: 5000 }) };
  // People do not see this field. Programs that fill in every form do, and are told that all went well.
  if (req.body.fax) return res.status(204).end();
  limit(`contact:${req.ip}`, 5, 60);
  limit("contact", 300, 24 * 60);
  await prisma.contactMessage.create({ data });
  res.status(204).end();
  if (env.contactEmail && canEmail()) inBackground(() => sendContact(env.contactEmail, data));
}

// For admins.
/** What still needs an answer comes first, then the newest. */
export async function list(req, res) {
  const page = /^[1-9]\d{0,5}$/.test(req.query.page) ? Number(req.query.page) : 1;
  const [total, messages] = await Promise.all([prisma.contactMessage.count(), prisma.contactMessage.findMany({ orderBy: [{ done: "asc" }, { id: "desc" }], skip: (page - 1) * PAGE, take: PAGE })]);
  res.json({ messages, pages: Math.max(1, Math.ceil(total / PAGE)) });
}

export async function update(req, res) {
  const { count } = await prisma.contactMessage.updateMany({ where: { id: req.params.id }, data: { done: validate.boolean(req.body.done, "done") } });
  found(count || null, "Message");
  res.status(204).end();
}

export async function remove(req, res) {
  await prisma.$transaction(async (tx) => {
    found((await tx.contactMessage.deleteMany({ where: { id: req.params.id } })).count || null, "Message");
    // Not whose it was: someone may have asked us to forget them.
    await record(tx, req.user.id, "Deleted a contact message");
  });
  res.status(204).end();
}

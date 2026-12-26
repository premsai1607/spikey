import { Prisma } from "@prisma/client";
import { onDuplicate, prisma } from "../db/index.js";
import { HttpError } from "../utils/http-error.js";

const omit = { userId: true, createdAt: true, watch: true, watchedAt: true };
const WEEK = 7 * 24 * 60 * 60 * 1000;

export const list = (userId, tx = prisma) => tx.competitor.findMany({ where: { userId }, omit: { ...omit, detail: true, social: true }, orderBy: { id: "asc" } });
export const withDetail = (userId) => prisma.competitor.findMany({ where: { userId }, omit, orderBy: { id: "asc" } });
/** With what the agents saw last time. The ones that waited longest come first. */
export const toWatch = (userId, tx) => tx.competitor.findMany({ where: { userId }, select: { id: true, name: true, site: true, watch: true, watchedAt: true, social: true }, orderBy: [{ watchedAt: { sort: "asc", nulls: "first" } }, { id: "asc" }] });
export const names = async (userId, tx) => (await list(userId, tx)).map((c) => c.name);
export const slugs = async (userId, tx) => (await list(userId, tx)).map((c) => c.slug);
export const count = (userId, tx = prisma) => tx.competitor.count({ where: { userId } });
export const addedThisWeek = (userId) => prisma.competitor.count({ where: { userId, createdAt: { gt: new Date(Date.now() - WEEK) } } });
export const find = (userId, slug, tx = prisma) => tx.competitor.findUnique({ where: { userId_slug: { userId, slug } }, omit });
/** The accounts found on its website, only while nobody has looked at them yet. */
export const suggestSocial = (userId, id, social) => prisma.competitor.updateMany({ where: { id, userId, social: { equals: Prisma.DbNull } }, data: { social } });
/** Does nothing when the user has removed the competitor in the meantime. */
export const update = (userId, id, data, tx = prisma) => tx.competitor.updateMany({ where: { id, userId }, data });
export const remove = async (userId, slug) => (await prisma.competitor.deleteMany({ where: { userId, slug } })).count > 0;
export const create = (userId, data, tx = prisma) => tx.competitor.create({ data: { ...data, userId }, omit }).catch(onDuplicate(new HttpError(409, `You already track ${data.name}.`)));

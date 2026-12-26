import { prisma } from "../db/index.js";
import { ago, until } from "../utils/when.js";

export async function list(userId) {
  const rows = await prisma.agent.findMany({
    where: { userId },
    select: { id: true, name: true, tracks: true, competitors: true, frequency: true, active: true, lastAlert: true, lastError: true, alerts: { select: { createdAt: true }, orderBy: { id: "desc" }, take: 1 } },
    orderBy: { id: "asc" },
  });
  return rows.map(({ alerts: [latest], ...a }) => ({ ...a, lastAlert: latest ? ago(latest.createdAt) : a.lastAlert }));
}
export const count = (userId, tx = prisma) => tx.agent.count({ where: { userId } });

/** One agent with its history. `detail` in the database is only used by the demo data. */
export async function find(userId, id) {
  const agent = await prisma.agent.findUnique({ where: { id, userId }, include: { alerts: { orderBy: { id: "desc" }, take: 50 } } });
  if (!agent) return null;
  const { name, tracks, competitors, frequency, active, lastError, detail: demo, alerts } = agent;
  return {
    id, name, tracks, competitors, frequency, active, lastError,
    checks: (demo?.checks ?? 0) + agent.checks,
    lastCheck: agent.lastRunAt ? ago(agent.lastRunAt) : (demo?.lastCheck ?? "Not yet"),
    nextCheck: until(agent.nextRunAt),
    chart: demo?.chart ?? null,
    take: demo?.take ?? null,
    history: [...alerts.map((a) => ({ tag: a.tag, text: a.title, detail: a.detail, source: a.source, when: ago(a.createdAt) })), ...(demo?.history ?? [])],
  };
}

export const create = (userId, data, tx = prisma) => tx.agent.create({ data: { ...data, userId } });
export const update = async (userId, id, data) => (await prisma.agent.updateMany({ where: { id, userId }, data })).count > 0;
export const remove = async (userId, id) => (await prisma.agent.deleteMany({ where: { id, userId } })).count > 0;

// For the scheduler.
/** Users with an agent whose turn has come, longest waiting first. */
export async function dueUsers(except, take) {
  if (take < 1) return [];
  const rows = await prisma.agent.groupBy({ by: ["userId"], where: { active: true, nextRunAt: { lte: new Date() }, userId: { notIn: except }, user: { suspended: false } }, _min: { nextRunAt: true }, orderBy: { _min: { nextRunAt: "asc" } }, take });
  return rows.map((r) => r.userId);
}
export const listAll = (userId, tx) => tx.agent.findMany({ where: { userId }, orderBy: { id: "asc" } });
export const set = (ids, data, tx = prisma) => tx.agent.updateMany({ where: { id: { in: ids } }, data });

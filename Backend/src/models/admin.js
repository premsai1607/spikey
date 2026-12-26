// The only queries that reach across accounts. Use them behind requireAdmin.
import { prisma } from "../db/index.js";
import { publicSubscription } from "../services/billing.js";

const DAY = 24 * 60 * 60 * 1000;
const PAGE = 50;
const ago = (days) => ({ gt: new Date(Date.now() - days * DAY) });
const orderFields = { id: true, plan: true, addOns: true, amount: true, promoCode: true, status: true, createdAt: true };
const account = { select: { name: true, email: true } };

export async function overview() {
  const [plans, newUsers, suspended, calls, runs, failures, orders] = await Promise.all([
    prisma.user.groupBy({ by: ["plan"], _count: true }),
    prisma.user.count({ where: { createdAt: ago(7) } }),
    prisma.user.count({ where: { suspended: true } }),
    prisma.researchJob.aggregate({ _sum: { calls: true }, where: { createdAt: ago(1) } }),
    prisma.researchJob.groupBy({ by: ["status"], _count: true, where: { createdAt: ago(7) } }),
    prisma.researchJob.findMany({ where: { status: "failed" }, select: { id: true, kind: true, error: true, createdAt: true, user: account }, orderBy: { id: "desc" }, take: 10 }),
    prisma.order.findMany({ select: { ...orderFields, user: account }, orderBy: { id: "desc" }, take: 10 }),
  ]);
  const plan = (name) => plans.find((p) => p.plan === name)?._count ?? 0;
  const [free, pro, business] = ["free", "pro", "business"].map(plan);
  return {
    users: { total: free + pro + business, free, pro, business, new: newUsers, suspended },
    research: { callsToday: calls._sum.calls ?? 0, runs: runs.reduce((sum, r) => sum + r._count, 0), failed: runs.find((r) => r.status === "failed")?._count ?? 0 },
    failures,
    orders,
  };
}

export async function users({ q, page }) {
  const contains = { contains: q, mode: "insensitive" };
  const where = q ? { OR: [{ email: contains }, { name: contains }, { company: contains }] } : {};
  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, company: true, plan: true, isAdmin: true, suspended: true, createdAt: true, _count: { select: { competitors: true } } },
      orderBy: { id: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
    }),
  ]);
  const calls = await prisma.researchJob.groupBy({ by: ["userId"], _sum: { calls: true }, where: { userId: { in: rows.map((u) => u.id) }, createdAt: ago(1) } });
  return {
    total,
    pages: Math.max(1, Math.ceil(total / PAGE)),
    users: rows.map(({ _count, ...u }) => ({ ...u, competitors: _count.competitors, callsToday: calls.find((c) => c.userId === u.id)?._sum.calls ?? 0 })),
  };
}

export const admins = () => prisma.user.findMany({ where: { isAdmin: true }, select: { id: true, name: true, email: true, isSuperAdmin: true, totpOn: true }, orderBy: [{ isSuperAdmin: "desc" }, { id: "asc" }] });

export async function user(id) {
  const [row, subscriptions, orders, research, log, calls] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, company: true, website: true, plan: true, addOns: true, isAdmin: true, suspended: true, createdAt: true, _count: { select: { competitors: true, insights: true, agents: true } } },
    }),
    prisma.subscription.findMany({ where: { userId: id, status: { not: "created" }, NOT: { status: { in: ["cancelled", "expired"] }, paidCount: 0 } }, orderBy: { id: "desc" }, take: 5 }),
    prisma.order.findMany({ where: { userId: id }, select: orderFields, orderBy: { id: "desc" }, take: 20 }),
    prisma.researchJob.findMany({ where: { userId: id }, select: { id: true, kind: true, status: true, error: true, createdAt: true }, orderBy: { id: "desc" }, take: 10 }),
    history({ targetUserId: id }),
    prisma.researchJob.aggregate({ _sum: { calls: true }, where: { userId: id, createdAt: ago(1) } }),
  ]);
  if (!row) return null;
  const { _count, ...account } = row;
  return { ...account, counts: _count, callsToday: calls._sum.calls ?? 0, subscriptions: subscriptions.map((s) => ({ ...publicSubscription(s), status: s.status, test: s.providerId.startsWith("test_") })), orders, research, history: log.entries };
}

/** Newest first. `email` is the account it was about, or null when it is gone. */
export async function history({ targetUserId, page = 1 } = {}) {
  const where = targetUserId ? { targetUserId } : {};
  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, include: { admin: { select: { name: true } } }, orderBy: { id: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
  ]);
  const people = await prisma.user.findMany({ where: { id: { in: rows.flatMap((r) => r.targetUserId ?? []) } }, select: { id: true, email: true } });
  return {
    pages: Math.max(1, Math.ceil(total / PAGE)),
    entries: rows.map(({ id, action, detail, createdAt, targetUserId: target, admin, adminId }) => ({ id, action, detail, createdAt, targetUserId: target, email: people.find((p) => p.id === target)?.email ?? null, admin: admin?.name ?? (adminId ? "Deleted admin" : "System") })),
  };
}

/** Everything that is for sale, including what the public does not see. */
export async function catalog() {
  const [plans, addOns, promos] = await Promise.all([prisma.planConfig.findMany({ orderBy: { id: "asc" } }), prisma.addOn.findMany({ orderBy: { id: "asc" } }), prisma.promo.findMany({ orderBy: { code: "asc" } })]);
  return { plans, addOns, promos };
}

/** Writes to the admin history. Call it in the same transaction as the change. */
export const record = (tx, adminId, action, { detail = "", targetUserId = null } = {}) => tx.auditLog.create({ data: { adminId, action, detail, targetUserId } });

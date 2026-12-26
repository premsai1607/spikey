import * as Alert from "../models/alert.js";
import * as Competitor from "../models/competitor.js";
import * as Insight from "../models/insight.js";
import * as Workspace from "../models/workspace.js";

export async function show(req, res) {
  const id = req.user.id;
  const [alerts, insights, total, added, { profile }] = await Promise.all([Alert.list(id), Insight.list(id), Competitor.count(id), Competitor.addedThisWeek(id), Workspace.find(id)]);
  const open = insights.filter((i) => !i.done);
  const opportunities = open.filter((i) => i.type === "Opportunity");
  res.json({
    competitors: { total, new: added },
    marketPosition: profile.marketPosition ?? null,
    opportunities: { total: opportunities.length, highImpact: opportunities.filter((i) => i.impact === "High").length },
    alerts: { unread: alerts.filter((a) => !a.isRead).length, needAction: open.filter((i) => i.type === "Threat").length },
    activity: alerts.slice(0, 5),
    actions: open.slice(0, 3),
  });
}

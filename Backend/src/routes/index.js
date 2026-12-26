import { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import admin from "./admin.js";
import agents from "./agents.js";
import alerts from "./alerts.js";
import auth from "./auth.js";
import billing from "./billing.js";
import business from "./business.js";
import { show as catalog } from "../controllers/catalog.js";
import { create as contact } from "../controllers/contact.js";
import competitors from "./competitors.js";
import dashboard from "./dashboard.js";
import insights from "./insights.js";
import reports from "./reports.js";
import research from "./research.js";
import settings from "./settings.js";

export default Router()
  .get("/health", (req, res) => res.json({ ok: true }))
  .get("/catalog", catalog)
  .post("/contact", contact)
  .use("/auth", auth)
  // Everything below needs a logged-in user.
  .use(requireAuth)
  .use("/admin", requireAdmin, admin)
  .use("/dashboard", dashboard)
  .use("/business", business)
  .use("/competitors", competitors)
  .use("/insights", insights)
  .use("/agents", agents)
  .use("/reports", reports)
  .use("/alerts", alerts)
  .use("/billing", billing)
  .use("/research", research)
  .use("/settings", settings);

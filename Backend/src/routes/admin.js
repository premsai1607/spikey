import { Router } from "express";
import * as admin from "../controllers/admin.js";
import * as messages from "../controllers/contact.js";
import { requireSuperAdmin } from "../middleware/auth.js";
import { numericId } from "../utils/http-error.js";

const users = Router()
  .param("id", numericId)
  .get("/", admin.users)
  .get("/:id", admin.showUser)
  .patch("/:id", admin.updateAccount)
  .delete("/:id", requireSuperAdmin, admin.removeAccount)
  .post("/:id/view", admin.viewAs);

const contact = Router()
  .param("id", numericId)
  .get("/", messages.list)
  .patch("/:id", messages.update)
  .delete("/:id", messages.remove);

export default Router()
  .get("/overview", admin.overview)
  .get("/history", admin.history)
  .use("/users", users)
  .use("/messages", contact)
  // Everything below is for super admins.
  .use(requireSuperAdmin)
  .get("/admins", admin.admins)
  .put("/admins", admin.setRole)
  .get("/catalog", admin.catalog)
  .put("/plans/:id", admin.updatePlan)
  .put("/add-ons/:id", admin.updateAddOn)
  .post("/promos", admin.createPromo)
  .put("/promos/:code", admin.updatePromo)
  .delete("/promos/:code", admin.removePromo);

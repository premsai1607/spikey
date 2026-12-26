import { Router } from "express";
import * as settings from "../controllers/settings.js";
import * as twoStep from "../controllers/two-step.js";
import { customerOnly } from "../middleware/auth.js";

export default Router()
  .get("/team", settings.team)
  .patch("/profile", customerOnly, settings.saveProfile)
  .post("/password", customerOnly, settings.changePassword)
  .delete("/account", customerOnly, settings.removeAccount)
  .post("/two-step", customerOnly, twoStep.start)
  .post("/two-step/confirm", customerOnly, twoStep.confirm)
  .delete("/two-step", customerOnly, twoStep.remove)
  .patch("/preferences", settings.savePreferences);

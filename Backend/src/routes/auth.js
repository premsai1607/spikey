import { Router } from "express";
import * as auth from "../controllers/auth.js";
import { login as twoStep } from "../controllers/two-step.js";
import { customerOnly, requireAuth } from "../middleware/auth.js";

export default Router()
  .post("/signup", auth.signup)
  .post("/login", auth.login)
  .post("/two-step", twoStep)
  .get("/google", auth.startGoogle)
  .get("/google/callback", auth.finishGoogle)
  .post("/logout", auth.logout)
  .post("/forgot-password", auth.forgotPassword)
  .post("/reset-password", auth.resetPassword)
  .post("/confirm-email", auth.confirmEmail)
  .post("/resend-confirmation", requireAuth, customerOnly, auth.resendConfirmation)
  .post("/stop-viewing", requireAuth, auth.stopViewing)
  .get("/me", requireAuth, auth.me);

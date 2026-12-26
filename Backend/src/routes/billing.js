import { Router } from "express";
import * as billing from "../controllers/billing.js";
import { customerOnly } from "../middleware/auth.js";

export default Router()
  .get("/", billing.show)
  .get("/quote", billing.quote)
  .post("/orders", customerOnly, billing.createOrder)
  .post("/confirm", customerOnly, billing.confirm)
  .post("/cancel", customerOnly, billing.cancel);

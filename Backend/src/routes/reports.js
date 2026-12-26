import { Router } from "express";
import * as reports from "../controllers/reports.js";
import { numericId } from "../utils/http-error.js";

export default Router()
  .param("id", numericId)
  .get("/", reports.list)
  .get("/:id", reports.show)
  .post("/:id/read", reports.markRead);

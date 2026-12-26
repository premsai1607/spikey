import { Router } from "express";
import * as alerts from "../controllers/alerts.js";

export default Router()
  .get("/", alerts.list)
  .post("/read-all", alerts.markAllRead);

import { Router } from "express";
import * as insights from "../controllers/insights.js";
import { numericId } from "../utils/http-error.js";

export default Router()
  .param("id", numericId)
  .get("/", insights.list)
  .patch("/:id", insights.update);

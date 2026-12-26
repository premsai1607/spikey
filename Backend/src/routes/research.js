import { Router } from "express";
import * as research from "../controllers/research.js";
import { numericId } from "../utils/http-error.js";

export default Router()
  .param("id", numericId)
  .get("/", research.latest)
  .post("/", research.create)
  .get("/:id", research.show);

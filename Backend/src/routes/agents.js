import { Router } from "express";
import * as agents from "../controllers/agents.js";
import { numericId } from "../utils/http-error.js";

export default Router()
  .param("id", numericId)
  .get("/", agents.list)
  .post("/", agents.create)
  .get("/:id", agents.show)
  .patch("/:id", agents.update)
  .delete("/:id", agents.remove);

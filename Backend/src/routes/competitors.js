import { Router } from "express";
import * as competitors from "../controllers/competitors.js";

export default Router()
  .get("/", competitors.list)
  .post("/", competitors.create)
  .get("/compare", competitors.compare)
  .get("/:slug", competitors.show)
  .put("/:slug/social", competitors.setSocial)
  .delete("/:slug", competitors.remove);

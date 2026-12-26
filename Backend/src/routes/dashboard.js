import { Router } from "express";
import * as dashboard from "../controllers/dashboard.js";

export default Router()
  .get("/", dashboard.show);

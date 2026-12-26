import { Router } from "express";
import * as business from "../controllers/business.js";

export default Router()
  .get("/", business.show)
  .get("/answers", business.answers)
  .patch("/answers", business.saveAnswers);

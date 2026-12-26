import { publicCatalog } from "../services/pricing.js";

export const show = async (req, res) => res.json(await publicCatalog());

import { HttpError } from "../utils/http-error.js";

/** Refuses changes that another website makes a visitor's browser send. Browsers set this header; pages cannot fake it. */
export function sameSite(req, res, next) {
  const from = req.headers["sec-fetch-site"];
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && from && from !== "same-origin") throw new HttpError(403, "This request came from another website.");
  next();
}

import express from "express";
import { env } from "./config/env.js";
import { webhook } from "./controllers/billing.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { sameSite } from "./middleware/same-site.js";
import routes from "./routes/index.js";

export const app = express();

app.disable("x-powered-by");
// The visitor's address is the one added by our own proxy, such as Nginx. Anything before it can be made up.
// Without such a proxy a visitor can make up the whole list, so never put the Frontend on the internet by itself.
app.set("trust proxy", env.proxies);
app.use(sameSite);
// Before the JSON reader: the signature is over the raw text.
app.post("/api/webhooks/razorpay", express.raw({ type: "*/*", limit: "200kb" }), webhook);
app.use(express.json({ limit: "50kb" }));
app.use((req, res, next) => {
  req.body ??= {};
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

import { app } from "./app.js";
import { env } from "./config/env.js";
import { runDue } from "./services/agents.js";
import { canPay, reconcile } from "./services/billing.js";
import { forgetOld } from "./services/followers.js";
import { runWeekly } from "./services/reports.js";
import { failInterrupted } from "./models/research-job.js";

await failInterrupted();

app.listen(env.port, env.host, (err) => {
  if (err) throw err;
  console.log(`Spikey API: http://${env.host}:${env.port}/api`);
  if (!env.smtpUrl) console.log(env.production ? "SMTP_URL is empty, so no emails are sent and passwords cannot be reset." : "SMTP_URL is empty, so emails are printed here instead of sent.");
  if (!env.geminiKey) console.log("GEMINI_API_KEY is empty, so research and agents do not run.");
  if (!env.google) console.log("GOOGLE_CLIENT_ID is empty, so Continue with Google does not work.");
  if (!canPay()) console.log("RAZORPAY_KEY_ID is empty, so nobody can buy a plan.");
});

setInterval(() => runDue().catch(console.error), 60_000);
setInterval(() => runWeekly().catch(console.error), 60_000);
setInterval(() => forgetOld().catch(console.error), 60 * 60_000);
setInterval(() => reconcile().catch(console.error), 10 * 60_000);
forgetOld().catch(console.error);
reconcile().catch(console.error);
runDue().catch(console.error);

# Spikey API

Node.js and Express backend for `Frontend`. Data is stored in PostgreSQL through Prisma. Needs Node 24 or newer.

```bash
npm install
cp .env.example .env   # then set DATABASE_URL and GEMINI_API_KEY
npm run db:deploy      # creates the database and tables
npm run dev            # http://127.0.0.1:4000/api
npm test               # uses its own databases: your database name + "_test", "_research_test" and "_billing_test"
```

Research runs in the background. Gemini builds the profile, suggests competitors, and each one is kept only if its own website could be read. Those pages are saved as sources. Google Search is not used, because Google's terms do not allow storing its results. To try the app without a key, start the server with `--import ./test/fake-gemini.js` and any `GEMINI_API_KEY`.

Agents run inside the server too. Once a minute it starts the ones that are due: daily at 9:00 in India, or Mondays for weekly ones, and a new agent at once. Each competitor's website is read once for all of a user's agents and compared with what it said last time, so the first check never gives alerts. These requests count towards the plan's daily limit. Run only one server: a restart loses the checks in progress until their next turn. New alerts are emailed after each run, in one message, to people who confirmed their address.

Agents can also count followers on YouTube, Instagram and X, through their official APIs and without AI. Each platform appears once its key is in `.env`, and the accounts are set on the competitor's page (research fills in the ones linked on the website). An alert is made when the number moved by at least 5% and 50 since the last alert. Numbers are deleted after 30 days, because YouTube's rules allow no more, and YouTube's numbers are left out of reports and never sent to the AI. Facebook and LinkedIn are not included: Facebook needs a separate review by Meta, and LinkedIn has no public way to do this.

Weekly reports are written on Mondays from 10:00 in India, after the agents, for every paying customer whose agents ran that week. A report holds the changes the agents found since the last one, plus a summary and actions by AI (one request, none in a quiet week). If the AI does not answer for six hours, the report goes out with the facts only. It is emailed to people who confirmed their address and left the switch on the Reports page on.

Email goes through any SMTP provider: set `SMTP_URL`, `MAIL_FROM` and `APP_URL` in `.env`. While `SMTP_URL` is empty, emails, including password reset links, are printed in the terminal, and in production they are refused.

Continue with Google needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. It logs in or creates an account. Accounts are recognised by Google's id, not by email. An existing account is linked only for Gmail and Google Workspace addresses, and if its address was never confirmed, its old password stops working. People without a password can set one from Settings.

Payments are monthly Razorpay subscriptions. Razorpay's record decides what an account has: after a payment, a webhook, or every 10 minutes when something is due, the server reads the subscription from Razorpay and changes the plan to match (`src/services/billing.js`). Cancelling stops all charges at once and keeps the plan until the paid month is over. A promo price is its own subscription that ends after its months. A price change in `/admin` is for new purchases only. While `RAZORPAY_KEY_ID` is empty, `PAYMENTS_TEST_MODE=true` gives plans without charging. Those end when test mode is turned off.

To try Razorpay on your computer: switch its dashboard to Test Mode, ask Razorpay to turn on Subscriptions if you do not see it, create a key under Account & Settings, API Keys, and put it in `.env` with any `RAZORPAY_WEBHOOK_SECRET`. Webhooks cannot reach localhost, but payments still work, and renewals are found within 10 minutes. Test cards are in Razorpay's documentation.

Prices, limits per plan (including AI requests per day), add-ons and promo codes are in the database and edited at `/admin`.

To open the admin panel at `/admin`, sign up in the app, then run `npm run make-admin -- you@example.com`. That makes a super admin. Add `--remove` to take it away. The panel opens only after the admin has set up two-step login with an authenticator app, and from then on every login of theirs needs a code. An admin who lost both phone and recovery codes is removed and added again, by another super admin or with this command. A super admin controls everything and adds others at `/admin/admins`. An ordinary admin only helps customers: users, orders, plan changes, suspending, and opening the app as a customer.

## Before going live

1. Put a proxy with HTTPS, such as Nginx or your host's load balancer, in front of the Frontend. It must add the visitor's address to `X-Forwarded-For`. Set `TRUSTED_PROXIES` to the number of such proxies.
2. Set `NODE_ENV=production` for both apps, and remove `PAYMENTS_TEST_MODE`. Login cookies are then only sent over HTTPS.
3. Keep `HOST=127.0.0.1`, or a private network, so that nobody can reach this API or PostgreSQL directly.
4. Give the app its own database user that owns only its database, not `postgres`:
   `CREATE ROLE spikey_app LOGIN PASSWORD '...';` then `CREATE DATABASE spikey OWNER spikey_app;`
5. Set `SMTP_URL`, `MAIL_FROM` and an https `APP_URL`, and add the SPF and DKIM records your email provider gives you, or the emails land in spam.
6. In Razorpay's live mode, create a key and a webhook to `https://your-domain/api/webhooks/razorpay` with every `subscription.` event. Put the key and the webhook's secret in `.env` as `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`. Refunds are made in Razorpay's dashboard and do not change the plan here.
7. For follower counts, set the keys you want in `.env`. YouTube requires the privacy policy at `/privacy` to stay online and to link to Google's. Instagram needs Meta's business verification and app review. X charges per account it reads, so set a spending limit there.
8. Fill in the email and postal address in `Frontend/src/lib/company.ts`, set `CONTACT_EMAIL` to hear about messages from the contact page (they are kept at `/admin/messages`), and let a lawyer read `/privacy` and `/terms`. Those two and `/security` describe what the app does, so change them together with it.
9. For Continue with Google, add `https://your-domain/api/auth/google/callback` to the OAuth client in Google Cloud, fill in its consent screen with the addresses of `/privacy` and `/terms`, and publish it. Until then only test users can log in.
10. Turn on daily database backups, and set a spending limit for the Gemini key.

## Free hosting: Neon and Render

`render.yaml` in the folder above runs both apps as one free Render service, so only the Frontend is on the internet. `Backend/.env` is not uploaded.

1. Create a project at https://neon.com in Singapore. Copy its connection string with "Connection pooling" switched off, because migrations need a direct connection.
2. Put the folder above in a private GitHub repository. At https://dashboard.render.com choose New, Blueprint, and pick it. Render asks for `DATABASE_URL` (the string from Neon). The site uses the address Render gives it. With your own domain, add `APP_URL` (`https://your-domain`) under Environment. Tables are created on the first start.
3. Sign up on the new site, then make yourself admin from your computer. In PowerShell, in this folder: `$env:DATABASE_URL="..."; npm run make-admin -- you@example.com; Remove-Item Env:DATABASE_URL`
4. Add the other keys from `.env.example` under Environment in Render when you have them. After the first deploy, check that `TRUSTED_PROXIES` is right for Render, because the limits per visitor depend on it.

Render's free service sleeps after 15 minutes without visitors, and the next visit takes up to a minute. Agents and reports only run while it is awake, and catch up when it wakes. A free timer service that opens `/api/health` at 9:01 in India every day, and at 10:01 on Mondays, starts them on time. Do not keep it awake all day: the server asks the database for work every minute, which would use up Neon's free hours before the month ends.

To change a table, edit `prisma/schema.prisma` and run `npm run db:migrate`. `npm run db:studio` opens the data in a browser. To start both apps together, run `npm run dev` in the folder above.

```
prisma/          tables and migrations
src/
  server.js       starts the server
  app.js          Express setup
  config/         environment settings
  routes/         URL to controller
  controllers/    read the request, send the reply
  services/       AI provider, research, agents, follower counts, weekly reports, email, pricing, payments, account creation
  models/         database queries, always limited to one user
  middleware/     login check, rate limits, requests from other websites, errors
  db/             connection, make-admin
  utils/          validation, passwords, dates, errors
test/             API tests
```

| Method | Path (under `/api`) | What it does |
| --- | --- | --- |
| POST | `/auth/signup`, `/auth/login`, `/auth/logout` | Session in an HttpOnly cookie |
| GET | `/auth/google`, `/auth/google/callback` | Continue with Google: go there, and come back |
| POST | `/auth/two-step` | Finish an admin's login with a `code` from their app, or a recovery code |
| GET | `/auth/me` | The logged-in user |
| POST | `/auth/forgot-password`, `/auth/reset-password` | Email a reset link, set a new password with its token |
| POST | `/auth/confirm-email`, `/auth/resend-confirmation` | Confirm the address, send that link again |
| GET | `/dashboard` | Totals, activity and next actions |
| GET | `/business` | Business profile |
| GET, PATCH | `/business/answers` | Onboarding answers |
| GET, POST | `/competitors` | List, add |
| GET, DELETE | `/competitors/:slug` | Detail, stop tracking |
| PUT | `/competitors/:slug/social` | Save its social accounts: `youtube`, `instagram`, `x` |
| GET | `/competitors/compare` | Comparison table |
| GET / PATCH | `/insights`, `/insights/:id` | List, mark done |
| GET, POST | `/agents` | List with plan usage, create |
| GET, PATCH, DELETE | `/agents/:id` | Detail, edit or pause, delete |
| GET | `/reports`, `/reports/:id` | List, full report |
| POST | `/reports/:id/read` | Mark read |
| GET / POST | `/alerts`, `/alerts/read-all` | List, mark all read |
| GET | `/billing`, `/billing/quote` | Subscriptions, payments and what can be bought; the price of an order |
| POST | `/billing/orders`, `/billing/confirm` | Start a payment, report that it went through |
| POST | `/billing/cancel` | Stop all charges, or one add-on with its `id` |
| POST | `/webhooks/razorpay` | For Razorpay only, checked by signature |
| POST | `/research` | Start research: `kind` is `full`, `insights` or `competitor` (with `slug`) |
| GET | `/research`, `/research/:id` | Latest full run, progress of one run |
| POST | `/contact` | Public: send a message with `name`, `email` and `text` |
| GET, PATCH, DELETE | `/admin/messages`, `/admin/messages/:id` | Admins only: read messages, mark them `done`, delete |
| GET | `/catalog` | Public: prices, add-ons and the advertised offer |
| GET | `/admin/overview`, `/admin/history` | Admins only: totals, admin history |
| GET | `/admin/catalog` | Super admins only: everything for sale |
| GET, PUT | `/admin/admins` | Super admins only: who is an admin. Send `email`, `role` (`none`, `admin`, `super`) and your `currentPassword` |
| GET | `/admin/users?q=&page=`, `/admin/users/:id` | Admins only: user list, one account |
| PATCH, DELETE | `/admin/users/:id` | Admins only: change `plan` or `suspended`, delete (super admins only, send its `email`) |
| POST | `/admin/users/:id/view`, `/auth/stop-viewing` | Admins only: use the app as a customer, and go back |
| PUT | `/admin/plans/:id`, `/admin/add-ons/:id` | Super admins only: prices, limits, texts |
| POST, PUT, DELETE | `/admin/promos`, `/admin/promos/:code` | Super admins only: promo codes |
| GET | `/settings/team` | Team members |
| PATCH | `/settings/profile`, `/settings/preferences` | Save settings. A new email needs `currentPassword` |
| POST, DELETE | `/settings/two-step`, `/settings/two-step/confirm` | Admins only: start and finish the setup, or turn it off to set it up again |
| DELETE | `/settings/account` | Stop all payments and delete the account for good. Needs `currentPassword` |
| POST | `/settings/password` | Change the password and log out other devices |

Errors are always `{ "error": "message" }`. Search for `shortcut:` to find where each one plugs in.

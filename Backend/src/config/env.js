// Render sets RENDER_EXTERNAL_URL to the address it gave the site. APP_URL wins when it is set too.
const { NODE_ENV = "development", HOST = "127.0.0.1", PORT = "4000", DATABASE_URL, PAYMENTS_TEST_MODE, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, TRUSTED_PROXIES = "1", GEMINI_API_KEY, SMTP_URL, CONTACT_EMAIL, MAIL_FROM = "Spikey <no-reply@localhost>", APP_URL = "http://localhost:3000", GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, YOUTUBE_API_KEY, INSTAGRAM_TOKEN, INSTAGRAM_USER_ID, X_BEARER_TOKEN } = { APP_URL: process.env.RENDER_EXTERNAL_URL, ...process.env };

export const env = {
  production: NODE_ENV === "production",
  host: HOST,
  port: Number(PORT),
  /** How many proxies in front of the Frontend add the visitor's address. The Frontend itself passes that list on unchanged. */
  proxies: Number(TRUSTED_PROXIES),
  databaseUrl: DATABASE_URL,
  geminiKey: GEMINI_API_KEY,
  /** "Continue with Google". */
  google: GOOGLE_CLIENT_ID ? { id: GOOGLE_CLIENT_ID, secret: GOOGLE_CLIENT_SECRET } : null,
  /** Follower counts. A platform without its key is not offered. */
  youtubeKey: YOUTUBE_API_KEY,
  instagram: INSTAGRAM_TOKEN ? { token: INSTAGRAM_TOKEN, userId: INSTAGRAM_USER_ID } : null,
  xToken: X_BEARER_TOKEN,
  smtpUrl: SMTP_URL,
  mailFrom: MAIL_FROM,
  /** Who hears about new messages from the contact page. */
  contactEmail: CONTACT_EMAIL,
  /** Where the links in emails go. Never taken from a request, which could name another site. */
  appUrl: new URL(APP_URL).origin,
  /** Used only while Razorpay is not set up. */
  testPayments: !RAZORPAY_KEY_ID && PAYMENTS_TEST_MODE === "true",
  razorpay: RAZORPAY_KEY_ID ? { keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET } : null,
};

if (!env.databaseUrl) throw new Error("Set DATABASE_URL in Backend/.env. See .env.example.");
if (!Number.isInteger(env.proxies) || env.proxies < 0) throw new Error("TRUSTED_PROXIES must be a whole number, such as 1.");
if (env.production && env.smtpUrl && (!process.env.MAIL_FROM || !env.appUrl.startsWith("https://"))) throw new Error("Set MAIL_FROM and an https APP_URL in Backend/.env, or the links in emails will not work.");
if (env.google && !env.google.secret) throw new Error("Set GOOGLE_CLIENT_SECRET in Backend/.env too.");
if (env.production && env.google && !env.appUrl.startsWith("https://")) throw new Error("Set an https APP_URL in Backend/.env, or Google login will not work.");
if (env.instagram && !/^\d+$/.test(env.instagram.userId ?? "")) throw new Error("Set INSTAGRAM_USER_ID in Backend/.env too: the number of your own Instagram business account.");
if (env.razorpay && !(env.razorpay.keySecret && env.razorpay.webhookSecret)) throw new Error("Set RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET in Backend/.env too.");
if (env.production && env.razorpay?.keyId.startsWith("rzp_test_")) throw new Error("RAZORPAY_KEY_ID is a test key, so anyone could get a paid plan with a test card. Use the live key in production.");
if (env.production && env.testPayments) throw new Error("PAYMENTS_TEST_MODE gives away paid plans. Turn it off in production.");

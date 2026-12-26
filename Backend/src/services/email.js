import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import * as Alert from "../models/alert.js";
import * as Token from "../models/email-token.js";
import { findById, preferencesOf } from "../models/user.js";

const smtp = env.smtpUrl && nodemailer.createTransport({
  url: env.smtpUrl,
  // Never send a password reset over a connection that others can read.
  requireTLS: !["localhost", "127.0.0.1"].includes(new URL(env.smtpUrl).hostname),
  connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000,
});

/** False only in production without SMTP_URL. On a developer's computer emails are printed in the terminal instead. */
export const canEmail = () => Boolean(smtp) || !env.production;

/** Tests replace `send`. */
export const mailer = {
  async send(message) {
    if (smtp) await smtp.sendMail({ from: env.mailFrom, ...message });
    else if (!env.production) console.log(`\n--- Email to ${message.to} (not sent: SMTP_URL is empty)\n${message.subject}\n\n${message.text}\n---\n`);
    else throw new Error("SMTP_URL is empty, so no email was sent.");
  },
};

/** For after the reply. Waiting would show, by its time, whether an account exists. */
export const inBackground = (work) => void work().catch((err) => console.error("An email was not sent:", err.message));

const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Builds the plain and the HTML version. `items` are { title, detail, link }. */
function letter({ to, subject, intro, items = [], button, footer }) {
  const html = [
    `<p>${escape(intro)}</p>`,
    ...items.map((i) => `<p style="border-top:1px solid #eee;padding-top:12px"><b>${escape(i.title)}</b><br>${escape(i.detail)}${i.link ? `<br><a href="${escape(i.link)}">See the page</a>` : ""}</p>`),
    button ? `<p><a href="${escape(button.link)}" style="display:inline-block;background:#ffdd55;color:#111;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">${escape(button.label)}</a></p>` : "",
    `<p style="color:#777;font-size:13px">${escape(footer)}</p>`,
  ].join("\n");
  const text = [intro, ...items.map((i) => [i.title, i.detail, i.link].filter(Boolean).join("\n")), button && `${button.label}: ${button.link}`, footer].filter(Boolean).join("\n\n");
  return { to, subject, text, html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222;max-width:560px">${html}</div>` };
}

// The token comes after "#", so it is never sent to a server on opening the page and stays out of logs.
const page = (path, token) => `${env.appUrl}${path}${token ? `#${token}` : ""}`;

export async function sendReset(user) {
  const token = await Token.create("reset", user, 30);
  await mailer.send(letter({ to: user.email, subject: "Set a new Spikey password", intro: "Someone asked to reset the password of your Spikey account. If it was you, set a new one within 30 minutes:", button: { label: "Set a new password", link: page("/reset-password", token) }, footer: "If it was not you, ignore this email. Your password stays the same." }));
}

export async function sendVerification(user) {
  const token = await Token.create("verify", user, 24 * 60);
  await mailer.send(letter({ to: user.email, subject: "Confirm your email for Spikey", intro: "Confirm that this is your address, so that Spikey can email you when a competitor makes a move.", button: { label: "Confirm my email", link: page("/confirm-email", token) }, footer: "The link works for 24 hours. If you did not sign up for Spikey, ignore this email and you will not get alerts." }));
}

/** Tells the owner about a change that a thief would want to keep quiet. */
export const sendNotice = (to, what) =>
  mailer.send(letter({ to, subject: `Your Spikey ${what} was changed`, intro: `The ${what} of your Spikey account was just changed.`, button: { label: "Reset my password", link: page("/forgot-password") }, footer: "If this was you, there is nothing to do. If not, reset your password now, and contact support if you can no longer log in." }));

/** To us. The answer goes to the person who wrote, but nobody checked that address. */
export const sendContact = (to, { name, email, text }) =>
  mailer.send({ ...letter({ to, subject: "New message from the Spikey website", intro: `${name} (${email}) wrote:`, items: [{ title: "Message", detail: text }], button: { label: "Open messages", link: page("/admin/messages") }, footer: "Reply to this email to answer. The address was typed by the sender and not checked, so do not share account details with it." }), replyTo: { name, address: email } });

export const sendDeleted = (to) =>
  mailer.send(letter({ to, subject: "Your Spikey account is deleted", intro: "Your account and all its research are deleted, and you will not be charged again. This cannot be undone.", footer: "You are welcome to sign up again at any time." }));

const day = (date) => date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const rs = (amount) => `Rs ${amount.toLocaleString("en-IN")}`;
const billing = (label) => ({ label, link: page("/billing") });

export const sendPaymentFailed = ({ email: to }, { amount, status }) =>
  mailer.send(letter({ to, subject: "Your Spikey payment did not go through", intro: status === "halted" ? `We could not collect ${rs(amount)} after several tries, so your plan is ending.` : `We could not collect ${rs(amount)} for your next month. Razorpay, our payment provider, tries again over the next days, and your plan stays on meanwhile.`, button: billing("Open billing"), footer: status === "halted" ? "Your competitors, agents and research are kept. Subscribe again any time to go on." : "Check that your card or bank account has enough money and that the payment is not blocked." }));

export const sendCancelled = ({ email: to }, what, until) =>
  mailer.send(letter({ to, subject: `Your Spikey ${what} is cancelled`, intro: `You will not be charged again.${until ? ` You can use what you paid for until ${day(until)}.` : ""}`, button: billing("Open billing"), footer: "If you did not do this, reset your password and contact support." }));

export const sendEnding = ({ email: to }, { paidUntil }, amount) =>
  mailer.send(letter({ to, subject: `Your Spikey offer ends on ${day(paidUntil)}`, intro: `Your discounted months are over on ${day(paidUntil)}. You will not be charged the normal price unless you choose to. To keep your plan, continue at ${rs(amount)} a month.`, button: billing("Continue my plan"), footer: "If you do nothing, your account moves to the Free plan on that day. Your data is kept." }));

export const sendReport = ({ email: to }, { id, title, content }) =>
  mailer.send(letter({
    to, subject: title, intro: content.summary,
    items: content.changes.slice(0, 5).map((c) => ({ title: c.text, detail: c.detail, link: c.source })),
    button: { label: "Open the full report", link: page(`/reports/${id}`) },
    footer: "AI writes the summary and can be wrong, so check the page before you act. To stop these emails, turn off Weekly report by email on the Reports page.",
  }));

/** Sends one email with every alert the user has not been emailed yet. An email that fails goes out with the next run. */
export async function emailAlerts(userId) {
  const user = await findById(userId);
  if (!user?.emailVerifiedAt || user.suspended || !preferencesOf(user).alertEmail) return;
  const alerts = await Alert.notEmailed(userId);
  if (!alerts.length) return;
  await mailer.send(letter({
    to: user.email,
    subject: alerts.length === 1 ? alerts[0].title : `${alerts.length} changes at your competitors`,
    intro: "Your Spikey agents found this:",
    items: alerts.map((a) => ({ title: a.title, detail: `${a.detail} (${a.competitor})`, link: a.source })),
    button: { label: "Open my alerts", link: page("/alerts") },
    footer: "AI reads the websites and can be wrong, so check the page before you act. To stop these emails, turn off Email alerts on the Alerts page.",
  }));
  await Alert.markEmailed(alerts.map((a) => a.id));
}

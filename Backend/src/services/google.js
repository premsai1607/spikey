import { env } from "../config/env.js";
import { HttpError } from "../utils/http-error.js";

/** Google sends people back here. The same address must be entered in Google Cloud. */
const back = () => `${env.appUrl}/api/auth/google/callback`;

export const loginUrl = ({ state, nonce }) =>
  `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: env.google.id, redirect_uri: back(), response_type: "code", scope: "openid email profile", state, nonce, prompt: "select_account" })}`;

/** Swaps the one-time code for who the person is. */
export async function whoIs(code, nonce) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ code, client_id: env.google.id, client_secret: env.google.secret, redirect_uri: back(), grant_type: "authorization_code" }),
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || typeof body?.id_token !== "string") {
    console.error("Google login failed:", res?.status ?? "no answer", body?.error ?? "");
    throw new HttpError(502, "Google did not answer.");
  }
  // Google says the signature needs no check here, because the token comes straight from its server over HTTPS.
  const claims = JSON.parse(Buffer.from(body.id_token.split(".")[1] ?? "", "base64url").toString());
  const valid = ["https://accounts.google.com", "accounts.google.com"].includes(claims.iss) && claims.aud === env.google.id && claims.exp * 1000 > Date.now() && claims.nonce === nonce;
  if (!valid || !claims.sub || !claims.email) throw new HttpError(400, "Google's answer is not for this login.");
  const email = claims.email.toLowerCase();
  return {
    googleId: claims.sub, email, name: (claims.name || email.split("@")[0]).slice(0, 200),
    // Only for these does Google know who has the mailbox today. Any other address may have a new owner since.
    ownsEmail: claims.email_verified === true && (email.endsWith("@gmail.com") || Boolean(claims.hd)),
  };
}

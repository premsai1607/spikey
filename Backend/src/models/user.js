import { onDuplicate, prisma } from "../db/index.js";
import { HttpError } from "../utils/http-error.js";

export const defaultPreferences = {
  reportEmail: true, reportInApp: true, reportSlack: false,
  alertEmail: true, alertPush: true, alertSlack: false, dailyDigest: false,
  agentAlerts: true, productUpdates: false,
  quietStart: "22:00", quietEnd: "07:00",
};

const emailTaken = onDuplicate(new HttpError(409, "An account with this email already exists."));

/** `data` may include nested rows, such as the user's workspace. */
export const create = (data) => prisma.user.create({ data }).catch(emailTaken);
export const findById = (id, tx = prisma) => tx.user.findUnique({ where: { id } });
export const findByEmail = (email) => prisma.user.findUnique({ where: { email: email.toLowerCase() } });
export const findByGoogleId = (googleId) => prisma.user.findUnique({ where: { googleId } });
export const update = (id, data, tx = prisma) => tx.user.update({ where: { id }, data }).catch(emailTaken);
export const preferencesOf = (user) => ({ ...defaultPreferences, ...user.preferences });

/** What the browser may see: never the password hash or the two-step secret. */
export const publicUser = (user) => {
  const { id, name, email, company, website, plan, addOns, isAdmin, isSuperAdmin, emailVerifiedAt, passwordHash, totpOn, recoveryCodes } = user;
  return { id, name, email, company, website, plan, addOns, isAdmin, isSuperAdmin, emailVerified: Boolean(emailVerifiedAt), hasPassword: Boolean(passwordHash), twoStep: totpOn, recoveryCodesLeft: recoveryCodes.length, preferences: preferencesOf(user) };
};

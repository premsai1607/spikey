import { withUserLock } from "../db/index.js";
import { clearLimit, limit } from "../middleware/rate-limit.js";
import * as User from "../models/user.js";
import { HttpError } from "../utils/http-error.js";
import { checkPassword, hashPassword } from "../utils/password.js";
import * as validate from "../utils/validate.js";

const emptyWorkspace = { profile: {}, comparison: { names: [], rows: [], win: [], trail: [] }, team: [] };

/** New accounts start empty, and have no password when they come from Google. `extra` lets the tests start with sample data. */
export async function createAccount({ name, email, password }, extra = {}) {
  return User.create({
    name,
    email: email.toLowerCase(),
    passwordHash: password ? await hashPassword(password) : null,
    company: "",
    website: "",
    workspace: { create: emptyWorkspace },
    ...extra,
  });
}

/** Finds or makes the account of someone who logged in at Google. `isNew` is true when it was just made. */
export async function googleAccount({ googleId, email, name, ownsEmail }) {
  const known = await User.findByGoogleId(googleId);
  if (known) return { user: known };
  const same = await User.findByEmail(email);
  if (!same) return { isNew: true, user: await createAccount({ name, email }, { googleId, emailVerifiedAt: ownsEmail ? new Date() : null }) };

  return withUserLock(same.id, async (tx) => {
    const user = await User.findById(same.id, tx);
    if (user?.email !== email || user.suspended) return { user };
    if (!ownsEmail || (user.emailVerifiedAt && user.googleId)) throw new HttpError(409, "This email has an account that was made in another way.");
    if (user.emailVerifiedAt) return { user: await User.update(user.id, { googleId }, tx) };
    // Nobody ever proved this address was theirs, so a stranger may have signed up with it. Now the owner is here: lock everyone else out.
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.emailToken.deleteMany({ where: { userId: user.id } });
    return { user: await User.update(user.id, { googleId, passwordHash: null, emailVerifiedAt: new Date() }, tx), lostPassword: Boolean(user.passwordHash) };
  });
}

/** Someone at an unlocked computer, or with a stolen session, must not be able to take over the account. */
export async function confirmPassword(user, password) {
  if (!user.passwordHash) throw new HttpError(403, "You log in with Google, so your account has no password. Set one under Settings first.");
  const given = validate.text(password, "Current password") && password;
  const key = `password:${user.id}`;
  limit(key, 10, 15);
  if (!(await checkPassword(given, user.passwordHash))) throw new HttpError(403, "Your current password is wrong.");
  clearLimit(key);
}

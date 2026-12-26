import { findByEmail, update } from "../models/user.js";
import { off } from "../services/two-step.js";
import { prisma } from "./index.js";

const [email, flag] = process.argv.slice(2);
const user = email && (await findByEmail(email));
if (!user) {
  console.error(email ? `No account uses ${email}. Sign up in the app first.` : "Usage: npm run make-admin -- you@example.com [--remove]");
  process.exitCode = 1;
} else {
  const isAdmin = flag !== "--remove";
  await update(user.id, { isAdmin, isSuperAdmin: isAdmin, ...(!isAdmin && off) });
  await prisma.auditLog.create({ data: { action: isAdmin ? "Made super admin" : "Removed as admin", detail: "From the command line", targetUserId: user.id } });
  console.log(`${email} is ${isAdmin ? "now a super admin" : "no longer an admin"}.`);
  if (isAdmin && !user.totpOn) console.log("Open /admin to set up two-step login. You need an authenticator app, such as Google Authenticator.");
}
await prisma.$disconnect();

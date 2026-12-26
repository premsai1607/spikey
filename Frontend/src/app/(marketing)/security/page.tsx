import type { Metadata } from "next";
import Link from "next/link";
import { Legal, linkClass } from "../legal";

export const metadata: Metadata = { title: "Security", description: "How Spikey protects your account, your data and your payments, and how to report a problem." };

// Only what the code really does. Change this page together with it, and add certificates or audits only once they exist.
export default function Security() {
  return (
    <Legal
      title="Security"
      sub="How we protect your account, your data and your payments, and how to report a problem."
      updated="26 December 2026"
      sections={[
        ["Your login", [
          "We never store your password itself, only a scrambled code made with scrypt, a method built to be slow to crack.",
          "Too many wrong passwords are blocked for a while, so nobody can keep guessing.",
          "Changing your password logs out your other devices, and we email you about it. If your email address is changed, we tell the old one, as long as you had confirmed it.",
          "You need your password to change your email or delete your account, even when you are already logged in.",
          "Links to reset a password work once, and only for 30 minutes.",
          "You can use “Continue with Google”. If you turned on two-step verification at Google, it protects that login too. Spikey’s own two-step login is only for our staff so far.",
        ]],
        ["Your data", [
          "Each account can open only its own competitors, agents, alerts and reports.",
          "The login cookie cannot be read by scripts, and on our live site it is only sent over an encrypted connection.",
          "The site refuses changes that another website tries to make in your name, and it cannot be shown inside another site’s page.",
          "You can delete your account and everything in it from Settings.",
        ]],
        ["Your payments", "You pay in Razorpay’s own secure window. Your card and UPI details go straight to Razorpay, and we never see or store them. We check every payment message to make sure it really comes from Razorpay."],
        ["AI", "Our AI research runs on Google’s Gemini. We send it your business profile and what we found about your competitors. We do not send your password or payment details, and we tell Google not to keep these requests in its history. The AI is told to ignore instructions hidden in the websites it reads, and it cannot change your account."],
        ["Our staff", "Everyone on our staff who can see customer data logs in with a password or Google, and then a code from their phone. Support staff can open your account to help you. That ends after an hour at most, and every visit is recorded. While they are in it, they cannot change your login, buy anything or delete your account. Changing prices, choosing admins and deleting accounts need a higher level of access."],
        ["What you can do", [
          "Use a password that you use nowhere else.",
          "Log out on computers you share.",
          "Never send us your password. We will not ask for it.",
        ]],
        ["Report a problem", <>If you find a weakness in Spikey, please tell us on our <Link href="/contact" className={linkClass}>contact page</Link> before you tell others. Say what you did and what happened. Please use only your own account, and do not open, change or delete other people&rsquo;s data.</>, <>No system is perfectly safe. Our <Link href="/privacy" className={linkClass}>privacy policy</Link> says what we store and who we share it with.</>],
      ]}
    />
  );
}

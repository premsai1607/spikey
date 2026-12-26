import type { Metadata } from "next";
import Link from "next/link";
import { company } from "@/lib/company";
import { Legal, linkClass, Out } from "../legal";

export const metadata: Metadata = { title: "Terms of service", description: "The rules for using Spikey, including payments, cancelling and refunds." };

// The payment rules match src/services/billing.js in the Backend. Change them together.
export default function Terms() {
  return (
    <Legal
      title="Terms of service"
      sub="The rules for using Spikey, including payments, cancelling and refunds."
      updated="26 December 2026"
      sections={[
        ["The agreement", <>These terms are between you and {company.name}, which runs Spikey. By creating an account you agree to them. If you sign up for a company, you confirm that you may do so for it. Our <Link href="/privacy" className={linkClass}>privacy policy</Link> explains how we handle your information.</>],
        ["Your account", "You must be 18 or older. Give correct details, keep your password secret, and tell us if someone else gets into your account. You are responsible for what is done with it."],
        ["What Spikey does", "Spikey reads public web pages and uses AI to describe your business, compare it with competitors, suggest actions and alert you to changes. Each plan has limits, such as the number of competitors and agents. They are shown on the pricing page."],
        ["AI can be wrong", "Research, scores, alerts and suggestions are made by AI from pages that can be incomplete or out of date. Check the source before you act on them. They are not legal, financial or investment advice, and what you decide is up to you."],
        ["Fair use", "You may not:", [
          "use Spikey to break the law, or to harass or harm anyone",
          "try to get into other accounts, get around plan limits, or overload or break the service",
          "resell Spikey, or copy it to build a competing product",
          "add personal secrets, or information you have no right to share",
        ]],
        ["Other companies’ services", <>Follower numbers come from YouTube, Instagram and X. By using YouTube numbers in Spikey you also agree to the <Out href="https://www.youtube.com/t/terms">YouTube Terms of Service</Out>. Payments go through Razorpay, under its own terms. We cannot promise that these services always work.</>],
        ["Plans and payments", "Paid plans and add-ons are billed every month in advance, in Indian rupees, until you cancel. A promo price lasts for the number of months shown at checkout. After that the plan ends, unless you choose to continue at the normal price. If a renewal payment fails, Razorpay tries again for a few days, and then the account moves to the Free plan. A price change does not affect a subscription you already have."],
        ["Cancelling and refunds", "You can cancel at any time on the Plans and billing page. We stop all further charges at once, and you keep your plan until the end of the month you paid for. We do not give money back for a month that has started, or for unused days when you move from Pro to Business, unless the law says we must. If you were charged by mistake, tell us and we will put it right."],
        ["Your content", "What you enter stays yours. You allow us to store it and use it to run Spikey for you, including sending it to the AI service that does the research. You may use the reports we make for you in your own business. The Spikey name, design and software stay ours."],
        ["Ending your account", "You can delete your account at any time on the Settings page. That stops all payments at once, and the rest of a paid month is not paid back, unless the law says it must be. We can suspend or close an account that breaks these terms. That also stops its payments."],
        ["Our responsibility", "We work to keep Spikey running and accurate, but we provide it as it is, and it can have errors or be unavailable at times. As far as the law allows, we are not responsible for lost profits, lost business or decisions made from the research, and our total responsibility to you is limited to what you paid us in the 12 months before the problem. Nothing here limits responsibility that the law does not allow us to limit."],
        ["Changes", "We can change Spikey and these terms. When we change the terms, we change the date at the top, and we tell account holders before an important change starts. If you do not agree, you can cancel before then."],
        ["Law", "The laws of India apply to these terms. If you are a consumer, you keep the rights your local law gives you."],
      ]}
    />
  );
}

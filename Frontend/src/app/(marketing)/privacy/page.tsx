import type { Metadata } from "next";
import { company } from "@/lib/company";
import { Legal, Out } from "../legal";

export const metadata: Metadata = { title: "Privacy policy", description: "What Spikey stores about you, who it is shared with, and how to have it deleted." };

// Every sentence describes what the app does today. Change this page together with the code that stores or shares data.
export default function Privacy() {
  return (
    <Legal
      title="Privacy policy"
      sub="What we store about you, who we share it with, and what you can ask of us."
      updated="26 December 2026"
      sections={[
        ["Who we are", `Spikey is run by ${company.name}. This policy covers this website and the Spikey app. We decide how the information described here is used.`],
        ["What we store", [
          "Your account: your name, email address, company, website and settings. Your password is stored only as a scrambled code that we cannot read.",
          "Your business: the answers you give when you set up Spikey, and the profile we write from them and from your website.",
          "Your research: the competitors you track, and the insights, agents, alerts and reports made for you.",
          "Your payments: what you bought, when, the amount and the payment reference. Card and UPI details go straight to Razorpay. We never see or store them.",
          "Your messages: your name, email address and what you write on our contact page.",
          "Safety records: a note of changes our staff make to your account. While you use the site, we also look at your internet address to stop password guessing and abuse.",
        ]],
        ["What we use it for", "We use this information to run your account, do the research you ask for, send the emails described below, take payments, help you, and keep Spikey safe. We do not sell it, and we do not use it for advertising."],
        ["Who we share it with", "We share only what each service needs to do its job:", [
          "Google (Gemini AI): your business profile and answers, your company name and website, and what we found about your competitors. Our AI research needs this. We do not send your password or payment details, and we tell Google not to keep these requests in its history.",
          "Razorpay: your name, email address and what you are buying, when you pay.",
          "Our email and hosting providers: they deliver our emails and run the servers that hold your data.",
          "YouTube, Instagram and X: only the account names of the competitors whose followers you ask us to count. Nothing about you.",
          "Authorities: when the law requires it.",
        ], "Some of these companies work outside India, so your information may be handled in other countries."],
        ["Google and YouTube", <>Spikey uses YouTube API Services to show the subscriber numbers of public channels. Google&rsquo;s own policy also applies to that: see the <Out href="http://www.google.com/policies/privacy">Google Privacy Policy</Out> and the <Out href="https://www.youtube.com/t/terms">YouTube Terms of Service</Out>. If you choose “Continue with Google”, Google tells us your name, email address and Google account number, and we use them only for your account and login. We get no access to anything else in your Google or YouTube account.</>],
        ["Information about competitors", "Spikey reads public pages of company websites, and public follower numbers. These pages can name people, such as a founder. If you are named in a customer’s research and want that removed, you can ask us."],
        ["Cookies", "We set one cookie that everyone who logs in gets. It keeps you logged in, and it goes when you close your browser, or after 30 days if you chose “Remember me”. If you log in with Google, a second one protects that step for 10 minutes. We use no advertising or tracking cookies. When you pay, Razorpay’s payment window may set its own."],
        ["Emails", "We email you to confirm your address, reset your password, and tell you about changes to your account and payments. We also send alerts and weekly reports. You can turn those two off on the Alerts and Reports pages."],
        ["How long we keep it", [
          "Your account and research: until your account is deleted. When you stop tracking a competitor, we delete its research at once. Alerts and reports that mention it stay in your account.",
          "Follower numbers: 30 days. Alerts can keep the numbers from Instagram and X for longer.",
          "Payment records: we keep these after your account is deleted, without your name or email, for our books.",
          "Messages from the contact page: until we have dealt with them and deleted them, or until you ask us to delete them.",
          "Backups: deleted information can stay in backups until those are replaced.",
        ]],
        ["How we protect it", "Passwords are scrambled, the login cookie cannot be read by scripts, and only your account can open your data. Our support staff can open your account to help you. They cannot change your email or password that way, and each visit is recorded. No system is perfectly safe, so please use a password you use nowhere else."],
        ["Your choices", "You can see and change your details, and delete your account, on the Settings page. You can also ask us for a copy of your information, to correct it, to delete it, or to stop using it. Where the law gives you more rights, such as naming someone to act for you or complaining to the Data Protection Board of India, you have those too. We may ask you to prove the account is yours first."],
        ["Children", "Spikey is made for businesses. It is not meant for anyone under 18."],
        ["Changes", "When we change this policy, we change the date at the top. We tell account holders before an important change starts."],
      ]}
    />
  );
}

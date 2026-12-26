import type { IconName } from "@/components/icon";
import type { Tone } from "@/components/ui";

/** What an agent can track. `id` is the value stored by the API. */
export const tracks: { id: string; icon: IconName; tone: Tone; name: string; text: string }[] = [
  { id: "Pricing", icon: "tag", tone: "warning", name: "Pricing changes", text: "New plans, discounts, price drops" },
  { id: "Launches", icon: "rocket", tone: "brand", name: "Product launches", text: "Features, releases, roadmaps" },
  { id: "Funding", icon: "coin", tone: "success", name: "Funding and investments", text: "Rounds, investors, acquisitions" },
  { id: "Followers", icon: "users", tone: "info", name: "Social followers", text: "Bigger changes in follower numbers" },
  { id: "Hiring", icon: "briefcase", tone: "neutral", name: "Hiring and growth", text: "Open roles, team size changes" },
  { id: "Website", icon: "globe", tone: "neutral", name: "Website changes", text: "Messaging, pages, new landing pages" },
  { id: "Ads", icon: "megaphone", tone: "neutral", name: "Promotions", text: "Offers and campaigns on their website" },
  { id: "News", icon: "news", tone: "neutral", name: "News and press", text: "Mentions and announcements" },
];

/** What can be chosen here. Followers needs a platform that the server has a key for. */
export const tracksFor = (platforms: string[]) =>
  tracks.flatMap((t) => (t.id !== "Followers" ? t : platforms.length ? { ...t, text: `On ${new Intl.ListFormat("en").format(platforms)}. Needs the accounts on the competitor's page` } : []));

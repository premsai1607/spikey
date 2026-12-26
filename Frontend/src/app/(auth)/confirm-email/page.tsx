import type { Metadata } from "next";
import { LinkForm } from "../link-form";

export const metadata: Metadata = { title: "Confirm your email" };

export default function Page() {
  return <LinkForm mode="confirm" />;
}

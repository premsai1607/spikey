import type { Metadata } from "next";
import { LinkForm } from "../link-form";

export const metadata: Metadata = { title: "Set a new password" };

export default function Page() {
  return <LinkForm mode="reset" />;
}

import type { Metadata } from "next";
import { company } from "@/lib/company";
import { linkClass } from "../legal";
import { Heading, wrap } from "../sections";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact", description: "Ask a question, get help with your account, or tell us what Spikey should do better." };

export default function Contact() {
  return (
    <div className={`${wrap} flex flex-col gap-10 pt-14 pb-20`}>
      <Heading h1 title="Contact us" sub="Ask a question, get help with your account, or tell us what Spikey should do better." />
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6">
        <ContactForm />
        {(company.email || company.address) && (
          <address className="flex flex-col gap-1 text-sm/[22px] not-italic text-soft">
            <b className="font-semibold text-ink">{company.name}</b>
            {company.email && <a href={`mailto:${company.email}`} className={`self-start ${linkClass}`}>{company.email}</a>}
            {company.address}
          </address>
        )}
      </div>
    </div>
  );
}

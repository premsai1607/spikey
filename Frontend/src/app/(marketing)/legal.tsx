import Link from "next/link";
import type { ReactNode } from "react";
import { company } from "@/lib/company";
import { Heading, wrap } from "./sections";

export const linkClass = "font-medium text-brand-600 underline underline-offset-2 hover:no-underline";
export const Out = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{children}</a>;

/** A text page. In a section, a list of texts is shown with bullets. */
export function Legal({ title, sub, updated, sections }: { title: string; sub: string; updated: string; sections: [string, ...(ReactNode | string[])[]][] }) {
  const all: typeof sections = [...sections, ["Contact us", <>Write to {company.name} on our <Link href="/contact" className={linkClass}>contact page</Link>{company.email && <>, by email to <a href={`mailto:${company.email}`} className={linkClass}>{company.email}</a></>}{company.address && `, by post to ${company.address}`}.</>]];
  return (
    <article className={`${wrap} pt-14 pb-20`}>
      <Heading h1 title={title} sub={sub} />
      <div className="mx-auto mt-10 flex max-w-[720px] flex-col gap-9">
        <p className="text-sm text-muted">Last updated: {updated}</p>
        {all.map(([heading, ...parts]) => (
          <section key={heading} className="flex flex-col gap-3 text-base/[26px] text-soft">
            <h2 className="text-xl font-semibold tracking-[-0.01em] text-ink">{heading}</h2>
            {parts.map((part, i) => Array.isArray(part)
              ? <ul key={i} className="flex list-disc flex-col gap-2 pl-5 marker:text-muted">{part.map((text, j) => <li key={j}>{text}</li>)}</ul>
              : <p key={i}>{part}</p>)}
          </section>
        ))}
      </div>
    </article>
  );
}

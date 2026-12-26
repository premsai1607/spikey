import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Bar, Button, Card, CardTitle, ListItem, PageHeader, Sources, Tag, TextLink } from "@/components/ui";
import { StartResearch } from "@/components/research";
import { api } from "@/lib/api";
import type { Business as Data } from "@/lib/types";

export const metadata: Metadata = { title: "My Business" };

const none = <span className="text-sm text-muted">Nothing added yet.</span>;
const edit = <TextLink href="/onboarding/customers">Edit</TextLink>;

export default async function Business() {
  const b = await api<Data>("/business");
  return (
    <>
      <PageHeader title="My Business" sub="Built by AI from your website and answers. Edit anything that looks off.">
        <StartResearch variant="outline" icon="refresh">Re-run analysis</StartResearch>
        <Button href="/onboarding/website" icon="pencil">Edit answers</Button>
      </PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-[18px]">
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-[14px] bg-success-100 text-2xl font-bold text-success-600">{(b.name || "?")[0]}</span>
              <div className="flex flex-col gap-0.5"><h2 className="text-[22px] font-bold tracking-[-0.01em]">{b.name || "Your business"}</h2><p className="text-sm text-soft">{[b.site, b.tagline].filter(Boolean).join("  ·  ")}</p></div>
            </div>
            <p className="max-w-[640px] text-[15px]/[23px] text-soft">{b.description || "Your profile appears here after the first research run."}</p>
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              {Object.entries(b.facts).map(([k, v]) => <div key={k} className="flex flex-col gap-0.5"><dt className="text-xs text-muted">{k}</dt><dd className="text-sm font-semibold">{v}</dd></div>)}
            </dl>
            <Sources urls={b.sources} />
          </Card>
          <Card className="flex flex-col gap-3">
            <CardTitle action={<TextLink href="/onboarding/business">Edit</TextLink>}>Products and pricing</CardTitle>
            {!b.products.length && none}
            {b.products.map(({ name, note, price }) => (
              <div key={name} className="flex items-center justify-between gap-3 rounded-xl bg-app p-3.5">
                <div className="flex flex-col gap-0.5"><h3 className="text-sm font-semibold">{name}</h3><p className="text-[13px] text-soft">{note}</p></div><Tag tone="neutral">{price || "Price not found"}</Tag>
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardTitle action={edit}>Target customers</CardTitle>
            <p className="text-sm/[21px] text-soft">{b.idealCustomer || none}</p>
            <div className="flex flex-wrap gap-2">{b.regions.map((t) => <Tag key={t} tone="brand">{t}</Tag>)}{b.segments.map((t) => <Tag key={t}>{t}</Tag>)}</div>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="flex flex-col gap-3"><CardTitle>Goals</CardTitle>{!b.goals.length && none}<ul className="flex flex-col gap-3">{b.goals.map((t) => <ListItem key={t} color="bg-success-600">{t}</ListItem>)}</ul></Card>
            <Card className="flex flex-col gap-3"><CardTitle>Challenges</CardTitle>{!b.challenges.length && none}<ul className="flex flex-col gap-3">{b.challenges.map((t) => <ListItem key={t} color="bg-danger-600">{t}</ListItem>)}</ul></Card>
          </div>
        </div>
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <Card className="flex flex-col gap-3.5">
            <CardTitle>Profile strength</CardTitle>
            <div className="flex items-center gap-2.5"><span className="text-4xl font-bold tracking-[-0.02em] text-brand-600">{b.strength}%</span><p className="text-[13px]/[18px] text-soft">{b.strength >= 80 ? "Strong." : "Add the missing details below."} Better data gives sharper insights.</p></div>
            <Bar value={b.strength} label="Profile strength" />
            <ul className="flex flex-col gap-3.5 text-[13px]">
              {b.checklist.map(({ text, done }) => <li key={text} className={`flex items-center gap-2.5 ${done ? "text-soft" : "font-medium"}`}><span className={`grid size-5 place-items-center rounded-full ${done ? "bg-success-600 text-white" : "bg-subtle"}`}>{done && <Icon name="check" size={12} />}</span>{text}</li>)}
            </ul>
          </Card>
          <Card className="flex flex-col gap-3"><CardTitle>Positioning</CardTitle>{!b.positioning.length && none}<ul className="flex flex-col gap-3">{b.positioning.map((t) => <ListItem key={t} icon="check" color="text-icon-active">{t}</ListItem>)}</ul></Card>
          <Card className="flex flex-col gap-3"><CardTitle>Keywords</CardTitle>{!b.keywords.length && none}<div className="flex flex-wrap gap-2">{b.keywords.map((t) => <Tag key={t}>{t}</Tag>)}</div></Card>
        </div>
      </div>
    </>
  );
}

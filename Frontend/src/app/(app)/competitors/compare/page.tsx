import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Button, Card, Empty, ListItem, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { Comparison } from "@/lib/types";

export const metadata: Metadata = { title: "Compare competitors" };

export default async function Compare() {
  const { names, rows, win, trail } = await api<Comparison>("/competitors/compare");
  if (!rows.length) {
    return (
      <>
        <PageHeader title="Compare competitors" sub="You against your closest rivals." back={{ href: "/competitors", label: "Back to competitors" }} />
        <Empty title="Nothing to compare yet" action={<Button href="/insights">Go to insights</Button>}>The comparison is made when we research your market, and again each time you generate new insights.</Empty>
      </>
    );
  }
  return (
    <>
      <PageHeader title="Compare competitors" sub="You against your closest rivals." back={{ href: "/competitors", label: "Back to competitors" }}>
        <Button href="/competitors" variant="outline" icon="swap">Change competitors</Button>
      </PageHeader>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white" tabIndex={0} role="region" aria-label="Comparison table">
        <table className="w-full min-w-[860px] table-fixed text-left text-sm">
          <thead className="bg-subtle">
            <tr className="h-14">
              <td />
              {names.map((n, i) => (
                <th key={n} scope="col" className={`px-5 font-semibold ${i ? "" : "bg-brand-50 text-brand-600"}`}>
                  <span className="flex items-center gap-2.5"><span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg text-[13px] font-bold ${i ? "bg-white text-soft" : "bg-brand-600 text-white"}`}>{n[0]}</span>{n}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, cells }) => (
              <tr key={label} className="h-[57px] border-t border-line">
                <th scope="row" className="px-5 font-medium text-soft">{label}</th>
                {cells.map((c, i) => (
                  <td key={names[i]} className={`px-5 ${i ? "" : "bg-brand-50 font-semibold"}`}>
                    {typeof c === "string" ? c : <span role="img" aria-label={c ? "Yes" : "No"} className={`grid size-6 place-items-center rounded-full ${c ? "bg-success-100 text-success-600" : "bg-subtle text-icon-muted"}`}><Icon name={c ? "check" : "x"} size={c ? 14 : 12} /></span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {([["Where you win", "bg-success-600", "check", "text-success-600", win],
          ["Where you trail", "bg-danger-600", "x", "text-[#f04438]", trail]] as const).map(([title, dot, icon, color, items]) => (
          <Card key={title} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold"><span className={`size-2.5 rounded-full ${dot}`} />{title}</h2>
            <ul className="flex flex-col gap-3">{items.map((t) => <ListItem key={t} icon={icon} color={color}>{t}</ListItem>)}</ul>
          </Card>
        ))}
      </div>
    </>
  );
}

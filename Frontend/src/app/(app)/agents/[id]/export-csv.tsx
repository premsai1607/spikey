import type { AgentDetail } from "@/lib/types";

type Alerts = AgentDetail["history"];

/** Excel would run a cell that starts with one of these as a formula, and the text comes from other companies' websites. */
const safe = (cell: string) => (/^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell);

export function ExportCsv({ alerts }: { alerts: Alerts }) {
  const rows = [["Type", "Alert", "Details", "Page", "When"], ...alerts.map(({ tag, text, detail = "", source = "", when }) => [tag, text, detail, source, when])];
  const csv = rows.map((row) => row.map((cell) => `"${safe(cell).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  return <a download="alert-history.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`} className="text-[13px] font-semibold text-brand-600 hover:underline">Export CSV</a>;
}

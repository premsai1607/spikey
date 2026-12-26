import { PageHeader } from "@/components/ui";

const bone = "rounded-full bg-subtle";

export default function Loading() {
  return (
    <>
      <PageHeader title="Competitors" sub="Loading your competitors." />
      <div aria-hidden className="grid gap-4 motion-safe:animate-pulse md:grid-cols-2 lg:gap-y-6 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center gap-3"><div className="size-11 rounded-xl bg-subtle" /><div className="flex flex-1 flex-col gap-2"><div className={`h-3.5 w-3/5 ${bone}`} /><div className={`h-2.5 w-2/5 ${bone}`} /></div></div>
            <div className={`h-3 ${bone}`} /><div className={`h-3 w-2/3 ${bone}`} /><div className="h-14 rounded-xl bg-subtle" /><div className={`h-1.5 ${bone}`} />
          </div>
        ))}
      </div>
    </>
  );
}

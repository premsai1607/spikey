import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./icon";
import { AvatarLink } from "./user";

export function Logo({ tone = "ink", width = 115 }: { tone?: "ink" | "cream"; width?: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise
  return <img src={`/logo-${tone}.svg`} alt="spikey.cc" width={width} height={Math.round(width * 0.1986)} className="block" />;
}

const buttonStyles = {
  primary: "rounded-full bg-accent px-4 py-2.5 text-ink hover:brightness-95",
  block: "w-full rounded-[10px] bg-accent px-4 py-2.5 text-ink hover:brightness-95",
  outline: "rounded-[10px] border border-line-strong bg-white px-4 py-2.5 text-ink hover:bg-app",
  dark: "w-full rounded-[10px] bg-ink px-4 py-2.5 text-white hover:opacity-90",
};

type ButtonProps = {
  variant?: keyof typeof buttonStyles;
  icon?: IconName;
  href?: string;
} & Omit<ComponentProps<"button">, "ref">;

export function Button({ variant = "primary", icon, href, className = "", children, ...props }: ButtonProps) {
  const cls = `inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm/[17px] font-semibold transition disabled:opacity-50 ${buttonStyles[variant]} ${className}`;
  const content = <>{icon && <Icon name={icon} />}{children}</>;
  return href ? <Link href={href} className={cls}>{content}</Link> : <button type="button" {...props} className={cls}>{content}</button>;
}

const tones = {
  brand: "bg-brand-100 text-brand-600",
  warning: "bg-warning-100 text-warning-600",
  danger: "bg-danger-100 text-danger-600",
  success: "bg-success-100 text-success-600",
  info: "bg-info-100 text-info-600",
  neutral: "bg-subtle text-soft",
  accent: "bg-accent text-ink",
};
export type Tone = keyof typeof tones;

const labelTones: Record<string, Tone> = {
  Pricing: "warning", Product: "info", Funding: "success", Expansion: "brand",
  "High impact": "danger", "Medium impact": "warning", "Quick win": "success",
  Threat: "danger", Opportunity: "brand",
  Direct: "brand", International: "info",
  "High threat": "danger", "Medium threat": "warning", "Low threat": "success",
  New: "brand", Owner: "brand", Active: "success",
  "Price drop": "warning", "New plan": "brand", Promotion: "success",
};

/** Tone comes from the label (Pricing, Direct, High threat...) unless given. */
export function Tag({ children, tone }: { children: string; tone?: Tone }) {
  return (
    <span className={`inline-block shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs/[15px] font-semibold ${tones[tone ?? labelTones[children] ?? "neutral"]}`}>
      {children}
    </span>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="self-start rounded-full bg-accent px-2 py-[3px] text-[10px]/3 font-bold tracking-[0.06em] text-ink">{children}</span>;
}

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section {...props} className={`rounded-2xl border border-line bg-white p-5 md:p-6 ${className}`} />;
}

export function CardTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[17px] font-semibold tracking-[-0.005em]">{children}</h2>
      {action}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="text-[13px] font-semibold text-brand-600 hover:underline">{children}</Link>;
}

export function DarkCard({ eyebrow, title, children, action, href }: { eyebrow?: string; title: string; children: ReactNode; action?: string; href?: string }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl bg-ink p-6 text-white">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="text-lg/[22px] font-bold tracking-[-0.005em]">{title}</h2>
      <p className="text-[13px]/[19px] opacity-70">{children}</p>
      {action && <Button variant="block" href={href}>{action}</Button>}
    </section>
  );
}

export function Letter({ children, className = "size-10 text-[15px]" }: { children: string; className?: string }) {
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-[10px] bg-subtle font-bold text-soft ${className}`}>{children}</span>;
}

export function IconTile({ name, tone = "neutral", className = "size-10", size = 20 }: { name: IconName; tone?: Tone; className?: string; size?: number }) {
  const color = tone === "brand" ? "bg-brand-100 text-icon-gold" : tones[tone];
  return <span className={`grid shrink-0 place-items-center rounded-[10px] ${color} ${className}`}><Icon name={name} size={size} /></span>;
}

export function NumberDot({ n }: { n: number }) {
  return <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-brand-100 text-[13px] font-bold text-brand-600">{n}</span>;
}

export function Bar({ value, color = "bg-brand-600", label, height = "h-2" }: { value: number; color?: string; label: string; height?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className={`w-full overflow-hidden rounded-full bg-line ${height}`}>
      <div className={`h-full rounded-full transition-[width] ${color}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export function ListItem({ icon, color, children }: { icon?: "check" | "x"; color: string; children: ReactNode }) {
  return (
    <li className="flex gap-2.5 text-sm/5 text-soft">
      {icon ? <Icon name={icon} className={`mt-0.5 ${color}`} /> : <span className={`mt-1.5 size-2 shrink-0 rounded-full ${color}`} />}
      {children}
    </li>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-line bg-white px-[18px] py-[18px]">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-lg sm:text-[22px] font-bold tracking-[-0.01em]">{value}</span>
      {note && <span className="mt-1 text-xs text-soft">{note}</span>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-[10px] border border-line-strong bg-white px-3 py-[11px] text-sm/[17px] text-ink placeholder:text-muted";

/** Failure text under a form or button. */
export function ErrorText({ children }: { children?: string }) {
  return children ? <p role="alert" className="rounded-[10px] bg-danger-100 p-3 text-sm font-medium text-danger-600">{children}</p> : null;
}

export function Field({ label, className = "", ...props }: { label: string } & ComponentProps<"input">) {
  return (
    <label className={`flex flex-col gap-1.5 text-xs font-medium text-soft ${className}`}>
      {label}
      <input {...props} className={`${inputClass} font-normal`} />
    </label>
  );
}

export function PageHeader({ title, sub, back, children }: { title: ReactNode; sub: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {back && (
          <Link href={back.href} className="no-print flex items-center gap-1.5 text-[13px] text-muted hover:text-soft">
            <Icon name="chevronLeft" size={14} />{back.label}
          </Link>
        )}
        <h1 className="text-[26px] font-bold tracking-[-0.014em] lg:text-[28px]">{title}</h1>
        <p className="text-sm text-soft lg:text-[15px]">{sub}</p>
      </div>
      {children && <div className="no-print order-last flex w-full flex-wrap gap-3 lg:order-none lg:w-auto">{children}</div>}
      <div className="no-print flex gap-3 self-start lg:self-center">
        <Link href="/alerts" aria-label="Alerts" className="grid size-10 place-items-center rounded-full border border-line bg-white text-[#4a5068] hover:bg-app">
          <Icon name="bell" size={18} />
        </Link>
        <AvatarLink />
      </div>
    </header>
  );
}

/** Shown where a list has nothing in it yet. */
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <Card className="flex flex-col items-start gap-3"><h2 className="text-[17px] font-semibold">{title}</h2><p className="max-w-[560px] text-sm/[21px] text-soft">{children}</p>{action}</Card>;
}

/** The pages a result was read from. More pages mean more confidence. */
export function Sources({ urls }: { urls: string[] }) {
  if (!urls.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
      <Tag tone={urls.length > 1 ? "success" : "warning"}>{urls.length > 1 ? "High confidence" : "Medium confidence"}</Tag>
      Sources
      {urls.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer nofollow" className="max-w-full truncate font-medium text-brand-600 hover:underline">{url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>)}
    </div>
  );
}

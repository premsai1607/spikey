"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { errorText } from "@/lib/send";
import { Icon } from "./icon";

export function Toggle({ label, defaultOn = false, onChange }: { label: string; defaultOn?: boolean; onChange?: (on: boolean) => Promise<void> }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label}
      onClick={() => {
        setOn(!on);
        // Put the switch back if the change was not saved.
        onChange?.(!on).catch((err) => { setOn(on); alert(errorText(err)); });
      }}
      className={`relative h-[22px] w-10 shrink-0 rounded-full transition-colors ${on ? "bg-brand-600" : "bg-line-strong"}`}>
      <span className={`absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white transition-transform ${on ? "translate-x-[18px]" : ""}`} />
    </button>
  );
}

export function Tabs({ items, active, onChange }: { items: { label: string; count?: number }[]; active: string; onChange: (label: string) => void }) {
  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 py-0.5 md:mx-0 md:px-0">
      {items.map(({ label, count }) => (
        <button key={label} type="button" aria-pressed={active === label} onClick={() => onChange(label)}
          className={`shrink-0 whitespace-pre rounded-full border px-4 py-[9px] text-sm/[17px] font-semibold transition-colors ${active === label ? "border-ink bg-ink text-white" : "border-line bg-white text-soft hover:border-line-strong"}`}>
          {label}{count !== undefined && `  ${count}`}
        </button>
      ))}
    </div>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  // A click made before React has loaded changes the box but not the state. Catch up once, on mount.
  useEffect(() => {
    if (ref.current?.checked !== checked) onChange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span className="relative grid size-5 shrink-0 place-items-center">
      <input ref={ref} type="checkbox" checked={checked} onChange={onChange} aria-label={label}
        className="peer size-5 appearance-none rounded-md border border-line-strong bg-white checked:border-brand-600 checked:bg-brand-600" />
      <Icon name="check" size={12} className="pointer-events-none absolute hidden text-white peer-checked:block" />
    </span>
  );
}

export function Chips({ options, defaultValue = [], max, label, name, small, addLabel, onChange }: { name?: string; onChange?: (picked: string[]) => void; options: string[]; defaultValue?: string[]; max?: number; label: string; small?: boolean; addLabel?: string }) {
  const [added, setAdded] = useState(defaultValue.filter((o) => !options.includes(o)));
  const [picked, setPickedState] = useState(defaultValue);
  const setPicked = (next: string[]) => { setPickedState(next); onChange?.(next); };
  const toggle = (o: string) => {
    if (max === 1) setPicked([o]);
    else if (picked.includes(o)) setPicked(picked.filter((p) => p !== o));
    else if (!max || picked.length < max) setPicked([...picked, o]);
  };
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {name && <input type="hidden" name={`${name}[]`} value={JSON.stringify(picked)} />}
      {[...options, ...added].map((o) => {
        const on = picked.includes(o);
        return (
          <button key={o} type="button" aria-pressed={on} onClick={() => toggle(o)}
            className={`rounded-full border transition-colors ${small ? "px-3.5 py-2 text-[13px]" : "px-4 py-2.5 text-sm"} ${on ? "border-brand-600 bg-brand-50 font-semibold text-brand-600" : "border-line-strong bg-white font-medium text-soft hover:border-brand-600"}`}>
            {o}
          </button>
        );
      })}
      {addLabel && (
        <input aria-label={addLabel} placeholder={`+ ${addLabel}`}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            const value = e.currentTarget.value.trim();
            if (!value || [...options, ...added].includes(value)) return;
            setAdded([...added, value]);
            if (!max || picked.length < max) setPicked([...picked, value]);
            e.currentTarget.value = "";
          }}
          className="w-32 rounded-full border border-line-strong bg-white px-3.5 py-2 text-[13px] font-medium placeholder:text-soft" />
      )}
    </div>
  );
}

export function Modal({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={label}
      className="m-auto w-[560px] max-w-[calc(100vw-24px)] rounded-3xl bg-app p-5 text-ink sm:p-8">
      <button type="button" onClick={onClose} aria-label="Close" className="ml-auto mb-3 grid size-8 place-items-center rounded-full text-soft hover:bg-subtle">
        <Icon name="x" />
      </button>
      {open && children}
    </dialog>
  );
}

"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Preset = { slug: string; name: string };

export function SystemPicker({ presets, current, weights, fields, base }: { presets: Preset[]; current: string; weights: Record<string, number>; fields: [string, string][]; base: string }) {
  const router = useRouter();
  const pathname = usePathname();
  // On phones the chip rows scroll sideways; keep the selected chips in view.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>(".seg [aria-pressed=true], .tabs [aria-current=page]").forEach((el) => {
      const row = el.parentElement!;
      if (row.scrollWidth > row.clientWidth) row.scrollLeft = el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2;
    });
  }, [pathname]);
  const isPreset = presets.some((p) => p.slug === current);
  const [open, setOpen] = useState(!isPreset);
  // Presets that weight other counters (NBA rugby, quarters) start the custom fields from 0.
  const [w, setW] = useState<Record<string, number>>(Object.fromEntries(fields.map(([k]) => [k, weights[k] ?? 0])));
  const apply = (next: typeof w) => {
    setW(next);
    router.replace(`${base.replace("__SYS__", fields.map(([k]) => next[k]).join("-"))}`, { scroll: false });
  };
  return (
    <div className="picker">
      <div className="lbl">Point system</div>
      <div className="seg" role="group" aria-label="Point system">
        {presets.map((p) => (
          <Link key={p.slug} aria-pressed={p.slug === current} href={base.replace("__SYS__", p.slug)} scroll={false}>{p.name}</Link>
        ))}
        <button aria-pressed={!isPreset} aria-expanded={open} onClick={() => setOpen((o) => !o)}>Custom ▾</button>
      </div>
      {open && (
        <div className="custom">
          {fields.map(([k, label]) => (
            <label key={k}>
              <span>{label}</span>
              <input type="number" inputMode="numeric" min={0} max={9} value={w[k]} onChange={(e) => apply({ ...w, [k]: Math.max(0, Math.min(9, parseInt(e.target.value) || 0)) })} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

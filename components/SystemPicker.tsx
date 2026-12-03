"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Preset = { slug: string; name: string };
const FIELDS = [["rw", "Reg win"], ["otw", "OT/SO win"], ["otl", "OT/SO loss"], ["rl", "Reg loss"]] as const;

export function SystemPicker({ presets, current, weights, base }: { presets: Preset[]; current: string; weights: Record<string, number>; base: string }) {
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
  const [w, setW] = useState({ rw: weights.rw, otw: weights.otw, otl: weights.otl, rl: weights.rl });
  const apply = (next: typeof w) => {
    setW(next);
    router.replace(`${base.replace("__SYS__", [next.rw, next.otw, next.otl, next.rl].join("-"))}`, { scroll: false });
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
          {FIELDS.map(([k, label]) => (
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

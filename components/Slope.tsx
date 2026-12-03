import Link from "next/link";
import type { Row } from "@/lib/standings";

/** Rank-to-rank slope chart. Lines are a stretched SVG; labels are HTML so text never scales. */
export function Slope({ rows, altName, teamHref, actualUnit = "pts", altUnit = "pts" }: { rows: Row[]; altName: string; teamHref: (ab: string) => string; actualUnit?: string; altUnit?: string }) {
  const n = rows.length;
  const rh = n > 16 ? 24 : n > 8 ? 30 : 44;
  const H = n * rh;
  const y = (r: number) => (r - 0.5) * rh;
  const col = (d: number) => (d > 0 ? "var(--up)" : d < 0 ? "var(--down)" : "var(--flat)");
  const byActual = [...rows].sort((a, b) => a.rankActual - b.rankActual);
  const hover = rows.map((t) => `.slope-body:has([data-t="${t.ab}"]:hover) :is(line,.lab):not([data-t="${t.ab}"]){opacity:.15}`).join("");
  return (
    <div className="slope">
      <style>{hover}</style>
      <div className="heads"><span>Actual rank · {actualUnit}</span><span>{altName} rank · {altUnit}</span></div>
      <div className="slope-body" style={{ height: H }}>
        <div className="slope-col left">
          {byActual.map((t) => (
            <Link key={t.ab} href={teamHref(t.ab)} className="lab" data-t={t.ab} style={{ top: y(t.rankActual) }}>
              {t.rankActual}. {t.ab} <em>{t.actualText}</em>
            </Link>
          ))}
        </div>
        <svg className="lines" viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden style={{ height: H }}>
          {rows.map((t) => (
            <line key={t.ab} data-t={t.ab} x1="0" x2="100" y1={y(t.rankActual)} y2={y(t.rankAlt)} stroke={col(t.delta)} strokeWidth={t.delta ? 4 : 2.5} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          ))}
        </svg>
        <div className="slope-col right">
          {rows.map((t) => (
            <Link key={t.ab} href={teamHref(t.ab)} className="lab" data-t={t.ab} style={{ top: y(t.rankAlt) }}>
              {t.rankAlt}. {t.ab} <em>{t.altText}</em>
              {t.delta !== 0 && <b style={{ color: col(t.delta) }}>{t.delta > 0 ? "▲" : "▼"}{Math.abs(t.delta)}</b>}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

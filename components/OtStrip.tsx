"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type StripDot = { href: string; share: number; rounds: number; fg: boolean; hl: boolean; tip: string[] };
const ROWS = ["Out in round 1", "Out in round 2", "Lost conf. final", "Lost Cup Final", "Won the Cup"];
const SHORT = ["R1 out", "R2 out", "CF out", "Lost Final", "Cup"];
const MAX = 0.45;

/** Every playoff team as a dot: x = share of wins after regulation, row = how far it went. */
export function OtStrip({ dots }: { dots: StripDot[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  const [tip, setTip] = useState<{ x: number; y: number; d: StripDot } | null>(null);
  const router = useRouter();
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 420, ml = W < 560 ? 94 : 150, mr = 14, mt = 10, mb = 34, rh = (H - mt - mb) / 5;
  const xs = (v: number) => ml + (Math.min(v, MAX) / MAX) * (W - ml - mr);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const placed = dots.map((d) => ({ d, x: xs(d.share), y: mt + (4 - d.rounds) * rh + rh / 2 + (rnd() - 0.5) * rh * 0.7 }))
    .sort((a, b) => Number(a.d.fg || a.d.hl) - Number(b.d.fg || b.d.hl));
  const ticks = Array.from({ length: 10 }, (_, i) => i * 0.05);
  return (
    <div className="fig" ref={box} style={{ height: H }}>
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label="Playoff teams by share of wins after regulation and playoff result">
          {ticks.map((v) => (
            <g key={v} className="ax">
              <line x1={xs(v)} x2={xs(v)} y1={mt} y2={H - mb} stroke="var(--line)" />
              {(W >= 560 || Math.round(v * 100) % 10 === 0) && <text x={xs(v)} y={H - 12} textAnchor="middle">{`${Math.round(v * 100)}%`}</text>}
            </g>
          ))}
          {[4, 3, 2, 1, 0].map((r, i) => {
            const y = mt + i * rh + rh / 2;
            const row = dots.filter((d) => d.rounds === r).map((d) => d.share).sort((a, b) => a - b);
            const md = row[Math.floor(row.length / 2)];
            return (
              <g key={r}>
                <text x={4} y={y + 5}>{W < 560 ? SHORT[r] : ROWS[r]}</text>
                {row.length > 0 && <line x1={xs(md)} x2={xs(md)} y1={y - rh * 0.42} y2={y + rh * 0.42} stroke="var(--ink)" strokeWidth={2.5} />}
              </g>
            );
          })}
          {placed.map(({ d, x, y }) => (
            <circle key={d.href} className="dot" cx={x} cy={y} r={d.hl ? 9 : d.fg ? 7 : 5.5}
              fill={d.hl ? "var(--ink)" : d.fg ? "var(--gold)" : "var(--up)"} fillOpacity={d.fg || d.hl ? 1 : 0.55} stroke="var(--panel)" strokeWidth={1.5}
              onMouseEnter={() => setTip({ x, y, d })} onMouseLeave={() => setTip(null)} onClick={() => router.push(d.href, { scroll: false })} />
          ))}
        </svg>
      )}
      {tip && (
        <div className="tip" style={{ left: Math.min(tip.x + 12, W - 250), top: Math.max(0, tip.y - 90) }}>
          {tip.d.tip.map((l, i) => (i === 0 ? <b key={i}>{l}</b> : <div key={i}>{l}</div>))}
        </div>
      )}
    </div>
  );
}

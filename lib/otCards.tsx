/* Share cards for the OT/SO insight page, rendered by next/og (Satori: flexbox only,
   every element with more than one child needs display:flex). Same look as lib/cards.tsx. */
import type React from "react";
import { BrandTag, LedStrip, C as T, D, K, M } from "./cards";
import { EFFECTS, LEAGUE_SHARE, RESULTS, isFoolsGold, ord, pct, seasonLabel, type TeamSeason } from "./otPlayoffs";
import { otPath } from "./otPlayoffs";

export const OT_SIZES = { og: [1200, 630], post: [1080, 1350] } as const;
export type OtFormat = keyof typeof OT_SIZES;

const C = { bg: T.bg, ice: T.ice, mute: T.mute, rw: T.up, ot: T.down, so: T.downSoft, gold: "#ffd36b", hi: T.hi, rule: T.rule, band: "rgba(255,255,255,0.05)" };

function Frame({ w, h, foot, children, path }: { w: number; h: number; foot: string; children: React.ReactNode; path: string }) {
  return (
    <div style={{ width: w, height: h, display: "flex", flexDirection: "column", background: C.bg, color: C.ice, fontFamily: M }}>
      <LedStrip w={w} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "0 60px" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 60px", padding: "20px 0 32px", borderTop: `2px solid ${C.rule}`, fontFamily: M, fontWeight: 500, fontSize: 20 }}>
        <span style={{ color: C.mute }}>{foot}</span>
        <BrandTag path={path} />
      </div>
    </div>
  );
}

function Bar({ label, v, color, h }: { label: string; v: number; color: string; h: number }) {
  return (
    <div style={{ display: "flex", position: "relative", height: h, background: C.band, alignItems: "center" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(1, ((v - 40) / 30) * 75)}%`, background: color }} />
      <div style={{ display: "flex", flex: 1, justifyContent: "space-between", alignItems: "center", padding: "0 20px", fontFamily: D, textTransform: "uppercase", fontWeight: 900 }}>
        <span style={{ fontSize: h * 0.38 * K }}>{label}</span>
        <span style={{ fontSize: h * 0.8 * K }}>{`${v.toFixed(1)}%`}</span>
      </div>
    </div>
  );
}

export function verdictCard(format: OtFormat) {
  const [w, h] = OT_SIZES[format];
  const og = format === "og";
  const block = (title: string, e: (typeof EFFECTS)["so"]) => (
    <div style={{ display: "flex", flexDirection: "column", gap: og ? 10 : 18, ...(og ? { flex: 1 } : {}) }}>
      <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (og ? 34 : 44) * K }}>{title}</div>
      <Bar label="REGULATION WINS" v={e.rw[0]} color={C.rw} h={og ? 72 : 90} />
      <Bar label="OT/SO WINS" v={e.xw[0]} color={C.ot} h={og ? 72 : 90} />
    </div>
  );
  return (
    <Frame w={w} h={h} path={otPath({})} foot={og ? "+5 wins of each kind · series win % vs an even opponent" : "Logistic model of 300 playoff series · 50% = coin flip"}>
      <div style={{ display: "flex", flexDirection: "column", paddingTop: og ? 36 : 56 }}>
        <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (og ? 28 : 34) * K, color: C.hi }}>NHL PLAYOFFS · 300 SERIES · 2006-2026</div>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (og ? 64 : 92) * K, lineHeight: 0.98, marginTop: 6 }}>
          <span>{"OVERTIME WINS WERE FOOL'S GOLD."}</span>
          <span>THEN 3-ON-3 ARRIVED.</span>
        </div>
        {!og && <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (34) * K, color: C.mute, marginTop: 28, lineHeight: 1.2 }}>Series win chance with 5 extra wins of each kind over 82 games, vs an even opponent</div>}
      </div>
      <div style={{ display: "flex", flexDirection: og ? "row" : "column", gap: og ? 40 : 60, marginTop: og ? 28 : 60 }}>
        {block("SHOOTOUT ERA 2006-15", EFFECTS.so)}
        {block("3-ON-3 ERA 2016-26", EFFECTS["3v3"])}
      </div>
    </Frame>
  );
}

export function teamCard(t: TeamSeason, format: OtFormat) {
  const [w, h] = OT_SIZES[format];
  const og = format === "og";
  const fg = isFoolsGold(t);
  const kicker = fg ? "FOOL'S GOLD SUSPECT" : t.share < 0.18 ? "BUILT IN REGULATION" : "OVERTIME CHECK";
  const resColor = t.roundsWon === 4 ? C.gold : t.roundsWon === 0 ? C.ot : C.ice;
  const parts: [string, number, string][] = [["Regulation", t.rw, C.rw], ["Overtime", t.otw, C.ot], ["Shootout", t.sow, C.so]];
  const nameSize = Math.min(og ? 76 : 96, Math.floor(((w - 120) / Math.max(10, t.name.length)) * 1.9));
  return (
    <Frame w={w} h={h} path={otPath({ team: t })} foot={`League typical: about ${pct(LEAGUE_SHARE)} of wins after regulation`}>
      <div style={{ display: "flex", flexDirection: "column", paddingTop: og ? 34 : 56 }}>
        <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (og ? 30 : 34) * K, color: fg ? C.gold : C.rw }}>{kicker}</div>
        <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (nameSize) * K, lineHeight: 1 }}>{t.name.toUpperCase()}</div>
        <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (og ? 32 : 40) * K, color: C.mute, marginTop: 8 }}>{`${seasonLabel(t.year)} · ${t.pts} POINTS · ${ord(t.ptsRank).toUpperCase()} IN THE NHL · ${ord(t.rwRank).toUpperCase()} IN REG. WINS`}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: og ? 10 : 50 }}>
        <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (og ? 170 : 240) * K, lineHeight: 1 }}>{pct(t.share)}</div>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (og ? 34 : 42) * K, color: C.mute, width: og ? 300 : 420, lineHeight: 1.15 }}>of its wins came in overtime or a shootout</div>
        {og && <div style={{ display: "flex", flex: 1, justifyContent: "flex-end", fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (52) * K, color: resColor, textAlign: "right" }}>{RESULTS[t.roundsWon].toUpperCase()}</div>}
      </div>
      <div style={{ display: "flex", height: og ? 44 : 70, marginTop: og ? 14 : 50, gap: 4 }}>
        {parts.filter((p) => p[1] > 0).map(([l, v, c]) => <div key={l} style={{ flex: v, background: c }} />)}
      </div>
      <div style={{ display: "flex", gap: 40, marginTop: 18, fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (og ? 28 : 34) * K }}>
        {parts.map(([l, v, c]) => (
          <div key={l} style={{ display: "flex", alignItems: "center", gap: 10 }}><div style={{ width: 22, height: 22, background: c }} /><span>{`${l} ${v}`}</span></div>
        ))}
      </div>
      {!og && (
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", marginBottom: 40 }}>
          <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (32) * K, color: C.mute }}>IN THE PLAYOFFS</div>
          <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (96) * K, color: resColor, lineHeight: 1 }}>{RESULTS[t.roundsWon].toUpperCase()}</div>
        </div>
      )}
    </Frame>
  );
}

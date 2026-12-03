/* Share cards for the OT/SO insight page, rendered by next/og (Satori: flexbox only,
   every element with more than one child needs display:flex). Same look as lib/cards.tsx. */
import type React from "react";
import { BrandTag } from "./cards";
import { EFFECTS, LEAGUE_SHARE, RESULTS, isFoolsGold, ord, pct, seasonLabel, type TeamSeason } from "./otPlayoffs";

export const OT_SIZES = { og: [1200, 630], post: [1080, 1350] } as const;
export type OtFormat = keyof typeof OT_SIZES;

const C = { bg: "#0a0f1d", ice: "#eef3fb", mute: "#8c98b2", rw: "#4f86ff", ot: "#ff4d5a", so: "#ff9aa2", gold: "#f0b94a", red: "#d0202e", blue: "#1747c9", rule: "#1c2640", band: "rgba(255,255,255,0.05)" };
const D = "Barlow Condensed";

function Frame({ w, h, foot, children }: { w: number; h: number; foot: string; children: React.ReactNode }) {
  return (
    <div style={{ width: w, height: h, display: "flex", flexDirection: "column", background: C.bg, color: C.ice, fontFamily: "Barlow" }}>
      <div style={{ display: "flex", height: 14, width: "100%" }}>
        <div style={{ width: "33%", background: C.blue }} /><div style={{ width: "13%" }} /><div style={{ width: "8%", background: C.red }} /><div style={{ width: "13%" }} /><div style={{ width: "33%", background: C.blue }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "0 60px" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 60px", padding: "20px 0 32px", borderTop: `2px solid ${C.rule}`, fontFamily: D, fontWeight: 600, fontSize: 28 }}>
        <span style={{ color: C.mute }}>{foot}</span>
        <BrandTag />
      </div>
    </div>
  );
}

function Bar({ label, v, color, h }: { label: string; v: number; color: string; h: number }) {
  return (
    <div style={{ display: "flex", position: "relative", height: h, background: C.band, alignItems: "center" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(1, ((v - 40) / 30) * 75)}%`, background: color }} />
      <div style={{ display: "flex", flex: 1, justifyContent: "space-between", alignItems: "center", padding: "0 20px", fontFamily: D, fontWeight: 800 }}>
        <span style={{ fontSize: h * 0.38 }}>{label}</span>
        <span style={{ fontSize: h * 0.8 }}>{`${v.toFixed(1)}%`}</span>
      </div>
    </div>
  );
}

export function verdictCard(format: OtFormat) {
  const [w, h] = OT_SIZES[format];
  const og = format === "og";
  const block = (title: string, e: (typeof EFFECTS)["so"]) => (
    <div style={{ display: "flex", flexDirection: "column", gap: og ? 10 : 18, ...(og ? { flex: 1 } : {}) }}>
      <div style={{ fontFamily: D, fontWeight: 800, fontSize: og ? 34 : 44 }}>{title}</div>
      <Bar label="REGULATION WINS" v={e.rw[0]} color={C.rw} h={og ? 72 : 90} />
      <Bar label="OT/SO WINS" v={e.xw[0]} color={C.ot} h={og ? 72 : 90} />
    </div>
  );
  return (
    <Frame w={w} h={h} foot={og ? "+5 wins of each kind · series win % vs an even opponent" : "Logistic model of 300 playoff series · 50% = coin flip"}>
      <div style={{ display: "flex", flexDirection: "column", paddingTop: og ? 36 : 56 }}>
        <div style={{ fontFamily: D, fontWeight: 800, fontSize: og ? 28 : 34, color: C.red }}>NHL PLAYOFFS · 300 SERIES · 2006-2026</div>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: D, fontWeight: 800, fontSize: og ? 64 : 92, lineHeight: 0.98, marginTop: 6 }}>
          <span>{"OVERTIME WINS WERE FOOL'S GOLD."}</span>
          <span>THEN 3-ON-3 ARRIVED.</span>
        </div>
        {!og && <div style={{ fontFamily: D, fontWeight: 600, fontSize: 34, color: C.mute, marginTop: 28, lineHeight: 1.2 }}>Series win chance with 5 extra wins of each kind over 82 games, vs an even opponent</div>}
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
    <Frame w={w} h={h} foot={`League typical: about ${pct(LEAGUE_SHARE)} of wins after regulation`}>
      <div style={{ display: "flex", flexDirection: "column", paddingTop: og ? 34 : 56 }}>
        <div style={{ fontFamily: D, fontWeight: 800, fontSize: og ? 30 : 34, color: fg ? C.gold : C.rw }}>{kicker}</div>
        <div style={{ fontFamily: D, fontWeight: 800, fontSize: nameSize, lineHeight: 1 }}>{t.name.toUpperCase()}</div>
        <div style={{ fontFamily: D, fontWeight: 600, fontSize: og ? 32 : 40, color: C.mute, marginTop: 8 }}>{`${seasonLabel(t.year)} · ${t.pts} POINTS · ${ord(t.ptsRank).toUpperCase()} IN THE NHL · ${ord(t.rwRank).toUpperCase()} IN REG. WINS`}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: og ? 10 : 50 }}>
        <div style={{ fontFamily: D, fontWeight: 800, fontSize: og ? 170 : 240, lineHeight: 1 }}>{pct(t.share)}</div>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: D, fontWeight: 600, fontSize: og ? 34 : 42, color: C.mute, width: og ? 300 : 420, lineHeight: 1.15 }}>of its wins came in overtime or a shootout</div>
        {og && <div style={{ display: "flex", flex: 1, justifyContent: "flex-end", fontFamily: D, fontWeight: 800, fontSize: 52, color: resColor, textAlign: "right" }}>{RESULTS[t.roundsWon].toUpperCase()}</div>}
      </div>
      <div style={{ display: "flex", height: og ? 44 : 70, marginTop: og ? 14 : 50, gap: 4 }}>
        {parts.filter((p) => p[1] > 0).map(([l, v, c]) => <div key={l} style={{ flex: v, background: c }} />)}
      </div>
      <div style={{ display: "flex", gap: 40, marginTop: 18, fontFamily: D, fontWeight: 600, fontSize: og ? 28 : 34 }}>
        {parts.map(([l, v, c]) => (
          <div key={l} style={{ display: "flex", alignItems: "center", gap: 10 }}><div style={{ width: 22, height: 22, background: c }} /><span>{`${l} ${v}`}</span></div>
        ))}
      </div>
      {!og && (
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", marginBottom: 40 }}>
          <div style={{ fontFamily: D, fontWeight: 600, fontSize: 32, color: C.mute }}>IN THE PLAYOFFS</div>
          <div style={{ fontFamily: D, fontWeight: 800, fontSize: 96, color: resColor, lineHeight: 1 }}>{RESULTS[t.roundsWon].toUpperCase()}</div>
        </div>
      )}
    </Frame>
  );
}

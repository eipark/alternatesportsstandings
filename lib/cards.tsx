/* Share-card layouts rendered by next/og (Satori). Satori supports flexbox only:
   every element with more than one child needs display:flex. */
import type React from "react";
import type { LeagueData } from "./types";
import type { PointSystem } from "./systems";
import { movers, ord, standings, type Row } from "./standings";
import { viewPath, type View } from "./view";
import { WORDS, BRAND, SITE_HOST } from "./brand";

export type Logos = Record<string, string>;

export const SIZES = { og: [1200, 630], post: [1080, 1350], story: [1080, 1920] } as const;
export type Format = keyof typeof SIZES;

/* Scoreboard theme: dot-matrix display type (Doto) and Inter text on black, amber LEDs. */
export const C = { bg: BRAND.bg, ice: BRAND.ink, mute: BRAND.mute, up: BRAND.up, down: BRAND.down, flat: "#4a4a50", hi: BRAND.hi, rule: BRAND.line, band: "rgba(255,255,255,0.045)", upSoft: "#c4ffbc", downSoft: "#ffb59a" };
export const D = "Doto";
export const M = "Inter";
/** Doto is a wide, monospaced dot face (0.6em per glyph vs Barlow Condensed's 0.43), so display sizes are scaled by K. */
export const K = 0.72;

/** A row of amber LED dots across the top of every card. */
export function LedStrip({ w }: { w: number }) {
  const n = Math.floor(w / 18);
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 9px 0", width: w }}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} style={{ width: 8, height: 8, borderRadius: 4, background: i % 6 === 0 ? C.hi : "rgba(255,176,0,0.28)" }} />
      ))}
    </div>
  );
}

/** Footer brand: the wordmark with its initials lit up, and the page's link under it. */
export function BrandTag({ after, size = 24, path }: { after?: string; size?: number; path?: string }) {
  const mark = (
    <div style={{ display: "flex", alignItems: "center" }}>
      {after ? <span style={{ color: C.mute, marginRight: 22 }}>{after}</span> : null}
      {WORDS.map((w, i) => (
        <div key={i} style={{ display: "flex", fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: size, marginLeft: i ? size * 0.45 : 0, color: C.ice }}>
          <span style={{ color: C.hi, textShadow: `0 0 ${size * 0.3}px rgba(255,176,0,0.7)` }}>{w.initial}</span>
          <span>{w.rest.toUpperCase()}</span>
        </div>
      ))}
    </div>
  );
  if (path === undefined) return mark;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
      {mark}
      <SiteLink path={path} size={Math.round(size * 0.85)} />
    </div>
  );
}

/** "alternatesportsstandings.com/nhl/3-2-1-0" with the host in ink and the path in amber. */
export function SiteLink({ path, size = 20 }: { path: string; size?: number }) {
  return (
    <div style={{ display: "flex", fontFamily: M, fontWeight: 700, fontSize: size, letterSpacing: 0.2 }}>
      <span style={{ color: C.ice }}>{SITE_HOST}</span>
      {path && path !== "/" ? <span style={{ color: C.hi }}>{path}</span> : null}
    </div>
  );
}

/** Team logo if we have one, else the team-colour bar. Logos are 3:2. */
export function Mark({ logo, color, h }: { logo?: string; color: string; h: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (logo) return <img src={logo} width={Math.round(h * 1.5)} height={h} style={{ objectFit: "contain" }} alt="" />;
  return <div style={{ width: 10, height: h, background: color }} />;
}

export const fmtDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function Delta({ d, size }: { d: number; size: number }) {
  const color = d > 0 ? C.up : d < 0 ? C.down : C.flat;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.2, color, fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (size) * K }}>
      {d !== 0 && (
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 10 10">
          <path d={d > 0 ? "M5 1 L9.5 9 L0.5 9 Z" : "M5 9 L9.5 1 L0.5 1 Z"} fill={color} />
        </svg>
      )}
      <span>{d === 0 ? "–" : Math.abs(d)}</span>
    </div>
  );
}

export function Frame({ w, h, children, data, sys, path }: { w: number; h: number; children: React.ReactNode; data: LeagueData; sys: PointSystem; path: string }) {
  const s = sys.w;
  return (
    <div style={{ width: w, height: h, display: "flex", flexDirection: "column", background: C.bg, color: C.ice, fontFamily: M, position: "relative" }}>
      <LedStrip w={w} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "0 60px" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 60px", padding: "20px 0 30px", borderTop: `2px solid ${C.rule}`, fontFamily: M, fontWeight: 500, fontSize: 18, gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", color: C.mute, lineHeight: 1.35 }}>
          <span>{s.sow === s.otw && s.sol === s.otl ? `${s.rw} reg win · ${s.otw} OT/SO win · ${s.otl} OT/SO loss · ${s.rl} reg loss` : `${s.rw} reg W · ${s.otw} OT W · ${s.sow} SO W · ${s.otl} OT L · ${s.sol} SO L · ${s.rl} reg L`}</span>
          <span>{`thru ${fmtDate(data.asOf)}`}</span>
        </div>
        <BrandTag path={path} />
      </div>
    </div>
  );
}

export function Title({ kicker, title, size }: { kicker: string; title: string; size: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", paddingTop: 56 }}>
      <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (34) * K, color: C.hi }}>{kicker}</div>
      <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (size) * K, lineHeight: 1, letterSpacing: -1 }}>{title}</div>
    </div>
  );
}

function scopeCard(data: LeagueData, sys: PointSystem, scopeId: string, format: Format, logos: Logos) {
  const [w, h] = SIZES[format];
  const scope = data.league.scopes.find((s) => s.id === scopeId)!;
  const rows = standings(data, sys.w, scopeId);
  const kicker = `${scope.long} · ${data.league.season}`;

  if (format === "og") {
    const m = movers(rows, 5);
    return (
      <Frame w={w} h={h} data={data} sys={sys} path={viewPath(data.league.id, sys.slug, { kind: "scope", scope: scopeId })}>
        <div style={{ display: "flex", flex: 1, gap: 50 }}>
          <div style={{ display: "flex", flexDirection: "column", width: 520 }}>
            <Title kicker={kicker} title={sys.headline} size={84} />
            <div style={{ fontSize: 24, color: C.mute, marginTop: 20, lineHeight: 1.35 }}>See who climbs and who falls.</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingTop: 60, gap: 8 }}>
            {(m.length ? m : rows.slice(0, 5)).map((r) => (
              <div key={r.ab} style={{ display: "flex", alignItems: "center", gap: 18, background: C.band, padding: "10px 18px" }}>
                <div style={{ display: "flex", width: 84, justifyContent: "center" }}><Mark logo={logos[r.ab]} color={r.color} h={52} /></div>
                <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (r.short.length > 8 ? 34 : 40) * K, flex: 1, whiteSpace: "nowrap" }}>{r.short.toUpperCase()}</div>
                <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (28) * K, color: C.mute }}>{`${ord(r.rankActual)} → ${ord(r.rankAlt)}`}</div>
                <div style={{ display: "flex", width: 70, justifyContent: "flex-end" }}><Delta d={r.delta} size={36} /></div>
              </div>
            ))}
          </div>
        </div>
      </Frame>
    );
  }

  const n = rows.length;
  const avail = h - 250 - 150 - 60;
  const rh = Math.min(110, Math.floor(avail / (n + 0.6)));
  const fs = Math.min(56, Math.round(rh * 0.55));
  const label = n > 16 ? (r: Row) => r.ab : (r: Row) => r.short.toUpperCase();
  return (
    <Frame w={w} h={h} data={data} sys={sys} path={viewPath(data.league.id, sys.slug, { kind: "scope", scope: scopeId })}>
      <Title kicker={kicker} title={sys.headline} size={88} />
      <div style={{ display: "flex", marginTop: 30, fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (24) * K, color: C.mute, height: rh * 0.6, alignItems: "center" }}>
        <div style={{ width: 110 }} />
        <div style={{ flex: 1 }}>{n <= 16 ? "TEAM   (REG W · OT/SO W · OT/SO L · REG L)" : "TEAM"}</div>
        <div style={{ width: 150, display: "flex", justifyContent: "flex-end" }}>{`${sys.name.toUpperCase()}`}</div>
        <div style={{ width: 130, display: "flex", justifyContent: "flex-end" }}>ACTUAL</div>
        <div style={{ width: 110, display: "flex", justifyContent: "flex-end" }}>RANK</div>
      </div>
      {rows.map((r, i) => (
        <div key={r.ab} style={{ display: "flex", alignItems: "center", height: rh, background: i % 2 ? "transparent" : C.band, margin: "0 -20px", padding: "0 20px" }}>
          <div style={{ width: 70, display: "flex", justifyContent: "flex-end", fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (fs) * K, color: C.mute }}>{r.rankAlt}</div>
          <div style={{ display: "flex", width: logos[r.ab] ? Math.round(rh * 0.72 * 1.5) + 24 : 50, justifyContent: "center", margin: "0 8px" }}><Mark logo={logos[r.ab]} color={r.color} h={Math.round(rh * (logos[r.ab] ? 0.72 : 0.62))} /></div>
          {n <= 16 ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (fs) * K, lineHeight: 1, whiteSpace: "nowrap" }}>{label(r)}</span>
              <div style={{ display: "flex", gap: 14, marginTop: 6, fontFamily: D, textTransform: "uppercase", fontSize: (Math.max(22, fs * 0.45)) * K, lineHeight: 1 }}>
                <span style={{ fontWeight: 700, color: C.mute }}>{`${r.o.rw}-${r.o.otw + r.o.sow}-${r.o.otl + r.o.sol}-${r.o.rl}`}</span>
                {r.inAlt && !r.inActual && <span style={{ fontWeight: 900, color: C.up }}>INTO THE PLAYOFFS</span>}
                {!r.inAlt && r.inActual && <span style={{ fontWeight: 900, color: C.down }}>OUT OF THE PLAYOFFS</span>}
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (fs) * K, whiteSpace: "nowrap" }}>{label(r)}</span>
              {r.inAlt && !r.inActual && <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (fs * 0.5) * K, color: C.up }}>INTO THE PLAYOFFS</span>}
              {!r.inAlt && r.inActual && <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (fs * 0.5) * K, color: C.down }}>OUT OF THE PLAYOFFS</span>}
            </div>
          )}
          <div style={{ width: 150, display: "flex", justifyContent: "flex-end", fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (fs * 1.05) * K }}>{r.alt}</div>
          <div style={{ width: 130, display: "flex", justifyContent: "flex-end", fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (fs * 0.75) * K, color: C.mute }}>{r.actual}</div>
          <div style={{ width: 110, display: "flex", justifyContent: "flex-end" }}><Delta d={r.delta} size={fs * 0.75} /></div>
        </div>
      ))}
    </Frame>
  );
}

function teamCard(data: LeagueData, sys: PointSystem, ab: string, format: Format, logos: Logos) {
  const [w, h] = SIZES[format];
  const lg = standings(data, sys.w, "league");
  const t = lg.find((r) => r.ab === ab);
  if (!t) return null;
  const divScope = data.league.scopes.find((s) => s.long.startsWith(t.div))!;
  const dv = standings(data, sys.w, divScope.id).find((r) => r.ab === ab)!;
  const verdict = t.inAlt && !t.inActual ? ["Into the playoffs", C.up] : !t.inAlt && t.inActual ? ["Out of the playoffs", C.down] : t.inAlt ? ["Still a playoff team", C.ice] : ["Still outside the playoffs", C.mute];
  const og = format === "og";
  const big = og ? 170 : 220;
  // Fit the name on one line beside the logo: Doto caps are 0.6em per character, and display sizes are scaled by K.
  const nameRoom = w - 120 - (logos[t.ab] ? Math.round((og ? 110 : 140) * 1.5) + 26 : 44);
  const nameSize = Math.min(og ? 80 : 96, Math.floor(nameRoom / (t.name.length * 0.62 * K)));

  const Tile = ({ label, a, b, d }: { label: string; a: number; b: number; d: number }) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, background: C.band, padding: "22px 30px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (30) * K, color: C.mute }}>
        <span>{label}</span>
        <Delta d={d} size={40} />
      </div>
      <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (og ? 72 : 80) * K, whiteSpace: "nowrap", marginTop: 8 }}>{`${ord(a)} → ${ord(b)}`}</div>
    </div>
  );
  const parts: [string, number, string][] = [
    ["Reg wins", t.o.rw, C.up], ["OT/SO wins", t.o.otw + t.o.sow, C.upSoft], ["OT/SO losses", t.o.otl + t.o.sol, C.downSoft], ["Reg losses", t.o.rl, C.down],
  ];

  return (
    <Frame w={w} h={h} data={data} sys={sys} path={viewPath(data.league.id, sys.slug, { kind: "team", team: ab })}>
      <div style={{ display: "flex", gap: 26, paddingTop: og ? 40 : 50, alignItems: "center" }}>
        {logos[t.ab] ? <Mark logo={logos[t.ab]} color={t.color} h={og ? 110 : 140} /> : <div style={{ width: 18, alignSelf: "stretch", background: t.color }} />}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (34) * K, color: C.hi }}>{sys.headline.toUpperCase()}</div>
          <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (nameSize) * K, lineHeight: 1, whiteSpace: "nowrap" }}>{t.name.toUpperCase()}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: og ? 40 : 0, marginTop: og ? 16 : 50, alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", width: og ? 300 : 440 }}>
          <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (32) * K, color: C.mute }}>ACTUAL POINTS</span>
          <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (big) * K, lineHeight: 1, color: C.mute }}>{t.actual}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: og ? 300 : 440 }}>
          <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (32) * K, color: C.mute }}>{`${sys.name.toUpperCase()} POINTS`}</span>
          <span style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (big) * K, lineHeight: 1 }}>{t.alt}</span>
        </div>
        {og && (
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 6, paddingBottom: 20 }}>
            <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (30) * K, color: C.mute }}>IN THE NHL</div>
            <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (64) * K }}>{`${ord(t.rankActual)} → ${ord(t.rankAlt)}`}<Delta d={t.delta} size={40} /></div>
            <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (36) * K, color: verdict[1] }}>{verdict[0]}</div>
          </div>
        )}
      </div>
      {!og ? (
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", gap: 40, marginTop: 50 }}>
            <Tile label="IN THE NHL" a={t.rankActual} b={t.rankAlt} d={t.delta} />
            <Tile label={`IN THE ${t.div.toUpperCase()}`} a={dv.rankActual} b={dv.rankAlt} d={dv.delta} />
          </div>
          <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (30) * K, color: C.mute, marginTop: 56 }}>HOW THEY GOT THEIR POINTS</div>
          <div style={{ display: "flex", height: 56, marginTop: 14, gap: 4 }}>
            {parts.filter((p) => p[1] > 0).map(([l, v, c]) => <div key={l} style={{ flex: v, background: c }} />)}
          </div>
          <div style={{ display: "flex", gap: 36, marginTop: 20, fontFamily: D, textTransform: "uppercase", fontWeight: 700, fontSize: (30) * K }}>
            {parts.map(([l, v, c]) => (
              <div key={l} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 22, height: 22, background: c }} />
                <span>{`${l} ${v}`}</span>
              </div>
            ))}
          </div>
          <div style={{ fontFamily: D, textTransform: "uppercase", fontWeight: 900, fontSize: (56) * K, color: verdict[1], marginTop: "auto", marginBottom: 40 }}>{verdict[0]}</div>
        </div>
      ) : (
        <div style={{ flex: 1 }} />
      )}
    </Frame>
  );
}

export function renderCard(data: LeagueData, sys: PointSystem, view: View, format: Format, logos: Logos = {}) {
  if (view.kind === "team") return teamCard(data, sys, view.team, format === "story" ? "post" : format, logos);
  return scopeCard(data, sys, view.scope, format === "post" && view.scope === "league" ? "story" : format, logos);
}

export function cardSize(view: View, format: Format): readonly [number, number] {
  if (view.kind === "team" && format === "story") return SIZES.post;
  if (view.kind === "scope" && view.scope === "league" && format === "post") return SIZES.story;
  return SIZES[format];
}

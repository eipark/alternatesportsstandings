/* Share-card layouts rendered by next/og (Satori). Satori supports flexbox only:
   every element with more than one child needs display:flex. */
import type React from "react";
import type { LeagueData, PointSystem, Team } from "./types";
import { movers, ord, standings, type Row } from "./standings";
import type { View } from "./view";
import { markDataUrl } from "./brand";

const MARK = markDataUrl({ shape: "circle" });
/** Footer brand: winking-ass badge + ASS wordmark. */
export function BrandTag({ after }: { after?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {after ? <span style={{ color: "#8c98b2", marginRight: 8 }}>{after}</span> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={MARK} width={44} height={44} alt="" />
      <span style={{ fontWeight: 800, fontSize: 34, letterSpacing: -0.5 }}>ASS</span>
    </div>
  );
}

export type Logos = Record<string, string>;

export const SIZES = { og: [1200, 630], post: [1080, 1350], story: [1080, 1920] } as const;
export type Format = keyof typeof SIZES;

const C = { bg: "#0a0f1d", ice: "#eef3fb", mute: "#8c98b2", up: "#4f86ff", down: "#ff4d5a", flat: "#56627c", red: "#d0202e", blue: "#1747c9", rule: "#1c2640", band: "rgba(255,255,255,0.04)" };
const D = "Barlow Condensed";

/** Team logo if we have one, else the team-colour bar. Logos are 3:2. */
function Mark({ logo, color, h }: { logo?: string; color: string; h: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (logo) return <img src={logo} width={Math.round(h * 1.5)} height={h} style={{ objectFit: "contain" }} alt="" />;
  return <div style={{ width: 10, height: h, background: color }} />;
}

const sum = (t: Team, keys: string[]) => keys.reduce((s, k) => s + (t.o[k] ?? 0), 0);
const fmtDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function Delta({ d, size }: { d: number; size: number }) {
  const color = d > 0 ? C.up : d < 0 ? C.down : C.flat;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.2, color, fontFamily: D, fontWeight: 800, fontSize: size }}>
      {d !== 0 && (
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 10 10">
          <path d={d > 0 ? "M5 1 L9.5 9 L0.5 9 Z" : "M5 9 L9.5 1 L0.5 1 Z"} fill={color} />
        </svg>
      )}
      <span>{d === 0 ? "–" : Math.abs(d)}</span>
    </div>
  );
}

function Frame({ w, h, children, data, sys }: { w: number; h: number; children: React.ReactNode; data: LeagueData; sys: PointSystem }) {
  return (
    <div style={{ width: w, height: h, display: "flex", flexDirection: "column", background: C.bg, color: C.ice, fontFamily: "Barlow", position: "relative" }}>
      <div style={{ display: "flex", height: 14, width: "100%" }}>
        <div style={{ width: "33%", background: C.blue }} />
        <div style={{ width: "13%" }} />
        <div style={{ width: "8%", background: C.red }} />
        <div style={{ width: "13%" }} />
        <div style={{ width: "33%", background: C.blue }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "0 60px" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 60px", padding: "20px 0 32px", borderTop: `2px solid ${C.rule}`, fontFamily: D, fontWeight: 600, fontSize: 28 }}>
        <span style={{ color: C.mute }}>{sys.footer}</span>
        <BrandTag after={`thru ${fmtDate(data.asOf)}`} />
      </div>
    </div>
  );
}

function Title({ kicker, title, size }: { kicker: string; title: string; size: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", paddingTop: 56 }}>
      <div style={{ fontFamily: D, fontWeight: 800, fontSize: 34, color: C.red, textTransform: "uppercase" }}>{kicker}</div>
      <div style={{ fontFamily: D, fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: -1 }}>{title}</div>
    </div>
  );
}

function scopeCard(data: LeagueData, sys: PointSystem, scopeId: string, format: Format, logos: Logos) {
  const [w, h] = SIZES[format];
  const scope = data.league.scopes.find((s) => s.id === scopeId)!;
  const rows = standings(data, sys.w, scopeId);
  const kicker = `${scope.long} · ${data.league.season}`;
  const parts = sys.parts ?? data.league.parts;

  if (format === "og") {
    const m = movers(rows, 5);
    return (
      <Frame w={w} h={h} data={data} sys={sys}>
        <div style={{ display: "flex", flex: 1, gap: 50 }}>
          <div style={{ display: "flex", flexDirection: "column", width: 520 }}>
            <Title kicker={kicker} title={sys.headline} size={84} />
            <div style={{ fontSize: 28, color: C.mute, marginTop: 20, lineHeight: 1.3 }}>See who climbs and who falls.</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingTop: 60, gap: 8 }}>
            {(m.length ? m : rows.slice(0, 5)).map((r) => (
              <div key={r.ab} style={{ display: "flex", alignItems: "center", gap: 18, background: C.band, padding: "10px 18px" }}>
                <div style={{ display: "flex", width: 84, justifyContent: "center" }}><Mark logo={logos[r.ab]} color={r.color} h={52} /></div>
                <div style={{ fontFamily: D, fontWeight: 800, fontSize: r.short.length > 8 ? 34 : 40, flex: 1, whiteSpace: "nowrap" }}>{r.short.toUpperCase()}</div>
                <div style={{ fontFamily: D, fontWeight: 600, fontSize: 28, color: C.mute }}>{`${ord(r.rankActual)} → ${ord(r.rankAlt)}`}</div>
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
    <Frame w={w} h={h} data={data} sys={sys}>
      <Title kicker={kicker} title={sys.headline} size={88} />
      <div style={{ display: "flex", marginTop: 30, fontFamily: D, fontWeight: 600, fontSize: 24, color: C.mute, height: rh * 0.6, alignItems: "center" }}>
        <div style={{ width: 110 }} />
        <div style={{ flex: 1 }}>{n <= 16 ? `TEAM   (${parts.map((p) => p.abbr.toUpperCase().replace(/^RW$/, "REG W").replace(/^RL$/, "REG L")).join(" · ")})` : "TEAM"}</div>
        <div style={{ width: 150, display: "flex", justifyContent: "flex-end" }}>{data.league.perGame ? "PTS/GAME" : sys.name.length > 10 ? "POINTS" : sys.name.toUpperCase()}</div>
        <div style={{ width: 130, display: "flex", justifyContent: "flex-end" }}>{data.league.perGame ? "RECORD" : "ACTUAL"}</div>
        <div style={{ width: 110, display: "flex", justifyContent: "flex-end" }}>RANK</div>
      </div>
      {rows.map((r, i) => (
        <div key={r.ab} style={{ display: "flex", alignItems: "center", height: rh, background: i % 2 ? "transparent" : C.band, margin: "0 -20px", padding: "0 20px" }}>
          <div style={{ width: 70, display: "flex", justifyContent: "flex-end", fontFamily: D, fontWeight: 800, fontSize: fs, color: C.mute }}>{r.rankAlt}</div>
          <div style={{ display: "flex", width: logos[r.ab] ? Math.round(rh * 0.72 * 1.5) + 24 : 50, justifyContent: "center", margin: "0 8px" }}><Mark logo={logos[r.ab]} color={r.color} h={Math.round(rh * (logos[r.ab] ? 0.72 : 0.62))} /></div>
          {n <= 16 ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <span style={{ fontFamily: D, fontWeight: 800, fontSize: fs, lineHeight: 1, whiteSpace: "nowrap" }}>{label(r)}</span>
              <div style={{ display: "flex", gap: 14, marginTop: 6, fontFamily: D, fontSize: Math.max(22, fs * 0.45), lineHeight: 1 }}>
                <span style={{ fontWeight: 600, color: C.mute }}>{parts.map((p) => sum(r, p.keys)).join("-")}</span>
                {r.inAlt && !r.inActual && <span style={{ fontWeight: 800, color: C.up }}>INTO THE PLAYOFFS</span>}
                {!r.inAlt && r.inActual && <span style={{ fontWeight: 800, color: C.down }}>OUT OF THE PLAYOFFS</span>}
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontFamily: D, fontWeight: 800, fontSize: fs, whiteSpace: "nowrap" }}>{label(r)}</span>
              {r.inAlt && !r.inActual && <span style={{ fontFamily: D, fontWeight: 800, fontSize: fs * 0.5, color: C.up }}>INTO THE PLAYOFFS</span>}
              {!r.inAlt && r.inActual && <span style={{ fontFamily: D, fontWeight: 800, fontSize: fs * 0.5, color: C.down }}>OUT OF THE PLAYOFFS</span>}
            </div>
          )}
          <div style={{ width: 150, display: "flex", justifyContent: "flex-end", fontFamily: D, fontWeight: 800, fontSize: fs * (r.altText.length > 3 ? 0.85 : 1.05) }}>{r.altText}</div>
          <div style={{ width: 130, display: "flex", justifyContent: "flex-end", fontFamily: D, fontWeight: 600, fontSize: fs * 0.75, color: C.mute }}>{r.actualText}</div>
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
  // Fit the name on one line beside the logo: Barlow Condensed 800 caps average about 0.5em per character.
  const nameRoom = w - 120 - (logos[t.ab] ? Math.round((og ? 110 : 140) * 1.5) + 26 : 44);
  const nameSize = Math.min(og ? 80 : 96, Math.floor(nameRoom / (t.name.length * 0.52)));

  const Tile = ({ label, a, b, d }: { label: string; a: number; b: number; d: number }) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, background: C.band, padding: "22px 30px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: D, fontWeight: 600, fontSize: 30, color: C.mute }}>
        <span>{label}</span>
        <Delta d={d} size={40} />
      </div>
      <div style={{ fontFamily: D, fontWeight: 800, fontSize: og ? 72 : 80, whiteSpace: "nowrap", marginTop: 8 }}>{`${ord(a)} → ${ord(b)}`}</div>
    </div>
  );
  // Each part: legend label, bar size (games, or points where parts overlap), colour.
  const byPts = data.league.barBy === "points";
  const parts: [string, number, string][] = (sys.parts ?? data.league.parts).map((p) => [
    `${p.label} ${sum(t, p.keys)}`,
    byPts ? p.keys.reduce((s, k) => s + (t.o[k] ?? 0) * (sys.w[k] ?? 0), 0) : sum(t, p.keys),
    p.color,
  ]);

  return (
    <Frame w={w} h={h} data={data} sys={sys}>
      <div style={{ display: "flex", gap: 26, paddingTop: og ? 40 : 50, alignItems: "center" }}>
        {logos[t.ab] ? <Mark logo={logos[t.ab]} color={t.color} h={og ? 110 : 140} /> : <div style={{ width: 18, alignSelf: "stretch", background: t.color }} />}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: D, fontWeight: 800, fontSize: 34, color: C.red }}>{sys.headline.toUpperCase()}</div>
          <div style={{ fontFamily: D, fontWeight: 800, fontSize: nameSize, lineHeight: 1, whiteSpace: "nowrap" }}>{t.name.toUpperCase()}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: og ? 40 : 0, marginTop: og ? 16 : 50, alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", width: og ? 300 : 440 }}>
          <span style={{ fontFamily: D, fontWeight: 600, fontSize: 32, color: C.mute }}>{data.league.actualLabel.toUpperCase()}</span>
          <span style={{ fontFamily: D, fontWeight: 800, fontSize: t.actualText.length > 3 ? Math.round(big * 0.72) : big, lineHeight: big / (t.actualText.length > 3 ? Math.round(big * 0.72) : big), color: C.mute }}>{t.actualText}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: og ? 300 : 440 }}>
          <span style={{ fontFamily: D, fontWeight: 600, fontSize: 32, color: C.mute }}>{data.league.perGame ? `${sys.name.toUpperCase()} PTS/GAME` : `${sys.name.toUpperCase()} POINTS`}</span>
          <span style={{ fontFamily: D, fontWeight: 800, fontSize: t.altText.length > 3 ? Math.round(big * 0.72) : big, lineHeight: big / (t.altText.length > 3 ? Math.round(big * 0.72) : big) }}>{t.altText}</span>
        </div>
        {og && (
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 6, paddingBottom: 20 }}>
            <div style={{ fontFamily: D, fontWeight: 600, fontSize: 30, color: C.mute }}>{`IN THE ${data.league.name}`}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: D, fontWeight: 800, fontSize: 64 }}>{`${ord(t.rankActual)} → ${ord(t.rankAlt)}`}<Delta d={t.delta} size={40} /></div>
            <div style={{ fontFamily: D, fontWeight: 800, fontSize: 36, color: verdict[1] }}>{verdict[0]}</div>
          </div>
        )}
      </div>
      {!og ? (
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", gap: 40, marginTop: 50 }}>
            <Tile label={`IN THE ${data.league.name}`} a={t.rankActual} b={t.rankAlt} d={t.delta} />
            <Tile label={`IN THE ${t.div.toUpperCase()}`} a={dv.rankActual} b={dv.rankAlt} d={dv.delta} />
          </div>
          <div style={{ fontFamily: D, fontWeight: 600, fontSize: 30, color: C.mute, marginTop: 56 }}>HOW THEY GOT THEIR POINTS</div>
          <div style={{ display: "flex", height: 56, marginTop: 14, gap: 4 }}>
            {parts.filter((p) => p[1] > 0).map(([l, v, c]) => <div key={l} style={{ flex: v, background: c }} />)}
          </div>
          <div style={{ display: "flex", gap: 36, marginTop: 20, fontFamily: D, fontWeight: 600, fontSize: 30, flexWrap: "wrap", rowGap: 12 }}>
            {parts.map(([l, v, c]) => (
              <div key={l} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 22, height: 22, background: c }} />
                <span>{l}</span>
              </div>
            ))}
          </div>
          <div style={{ fontFamily: D, fontWeight: 800, fontSize: 56, color: verdict[1], marginTop: "auto", marginBottom: 40 }}>{verdict[0]}</div>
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

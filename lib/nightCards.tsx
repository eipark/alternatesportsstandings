/* Share cards for one night of games (next/og / Satori: flexbox only). */
import type { PointSystem } from "./systems";
import { ord } from "./standings";
import { nightMovers, nightPath, type NightGameRow, type NightReport, type NightRow } from "./night";
import { C, D, Delta, Frame, K, M, Mark, SIZES, Title, type Logos } from "./cards";

export type NightFormat = "og" | "post";

const day = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).toUpperCase();
const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function summary(r: NightReport) {
  const n = r.games.length, ot = r.games.filter((g) => g.end !== "REG").length;
  return `${n} game${n === 1 ? "" : "s"} · ${ot ? `${ot} past regulation` : "all decided in regulation"}`;
}

/** One game as a two-line box score with the alternate points each side earned. */
function Game({ g, logos, w, h }: { g: NightGameRow; logos: Logos; w: number; h: number }) {
  const lh = Math.floor((h - 14) / 2);
  const fs = Math.round(lh * 0.78);
  const side = (ab: string, score: number, pts: number, won: boolean) => (
    <div style={{ display: "flex", alignItems: "center", height: lh, gap: 10 }}>
      <div style={{ display: "flex", width: Math.round(lh * 0.8 * 1.5), justifyContent: "center" }}><Mark logo={logos[ab]} color={C.flat} h={Math.round(lh * 0.8)} /></div>
      <span style={{ fontFamily: D, fontWeight: 900, fontSize: fs * K * 1.1, color: won ? C.ice : C.mute, width: fs * 1.6 }}>{ab}</span>
      <span style={{ fontFamily: D, fontWeight: 900, fontSize: fs * K * 1.1, color: won ? C.ice : C.mute, flex: 1 }}>{String(score)}</span>
      <span style={{ fontFamily: D, fontWeight: 900, fontSize: fs * K * 1.1, color: pts ? C.hi : C.flat }}>{`+${pts}`}</span>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", width: w, height: h, background: C.band, padding: "7px 14px 7px 8px", position: "relative" }}>
      {side(g.away, g.as, g.awayAlt, g.as > g.hs)}
      {side(g.home, g.hs, g.homeAlt, g.hs > g.as)}
      {g.end !== "REG" && (
        <div style={{ position: "absolute", left: Math.round(w * 0.56), top: Math.round(h / 2 - 13), display: "flex", fontFamily: M, fontWeight: 800, fontSize: 18, color: C.bg, background: C.hi, padding: "2px 7px" }}>{g.end}</div>
      )}
    </div>
  );
}

function MoverRow({ r, logos, h, fs, pts = true }: { r: NightRow; logos: Logos; h: number; fs: number; pts?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, background: C.band, padding: "0 18px", height: h }}>
      <div style={{ display: "flex", width: Math.round(h * 0.7 * 1.5), justifyContent: "center" }}><Mark logo={logos[r.ab]} color={r.color} h={Math.round(h * 0.7)} /></div>
      <div style={{ fontFamily: D, fontWeight: 900, fontSize: (r.short.length > 8 ? fs * 0.85 : fs) * K, flex: 1, whiteSpace: "nowrap" }}>{r.short.toUpperCase()}</div>
      <div style={{ fontFamily: D, fontWeight: 700, fontSize: fs * 0.7 * K, color: C.mute, whiteSpace: "nowrap" }}>{`${ord(r.before)} → ${ord(r.after)}`.toUpperCase()}</div>
      {pts && <div style={{ fontFamily: D, fontWeight: 700, fontSize: fs * 0.7 * K, color: r.altAfter > r.altBefore ? C.hi : C.flat, width: fs * 2.5, display: "flex", justifyContent: "flex-end", whiteSpace: "nowrap" }}>{`${sgn(r.altAfter - r.altBefore)} PTS`}</div>}
      <div style={{ display: "flex", width: fs * 1.4, justifyContent: "flex-end" }}><Delta d={r.move} size={fs * 0.9} /></div>
    </div>
  );
}

const Label = ({ children }: { children: string }) => (
  <div style={{ fontFamily: D, fontWeight: 700, fontSize: 30 * K, color: C.mute, textTransform: "uppercase" }}>{children}</div>
);

export function renderNightCard(r: NightReport, sys: PointSystem, format: NightFormat, logos: Logos = {}) {
  const [w, h] = SIZES[format];
  // The printed link is the daily page: short enough for the footer, and where a reader wants to go next.
  const path = nightPath(r.data.league.id, sys.slug);
  const kicker = format === "og" ? `${sys.name} · ${day(r.date)}` : `${sys.headline} · ${day(r.date)}`;
  const empty = <div style={{ fontFamily: M, fontSize: 26, color: C.mute }}>No team changed places in the league table.</div>;

  if (format === "og") {
    const m = nightMovers(r.rows, 5);
    return (
      <Frame w={w} h={h} data={r.data} sys={sys} path={path}>
        <div style={{ display: "flex", flex: 1, gap: 44 }}>
          <div style={{ display: "flex", flexDirection: "column", width: 470 }}>
            <Title kicker={kicker} title="Who moved last night" size={92} />
            <div style={{ fontSize: 24, color: C.mute, marginTop: 20, lineHeight: 1.35 }}>{summary(r)}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingTop: 60, gap: 8 }}>
            {m.length ? m.map((x) => <MoverRow key={x.ab} r={x} logos={logos} h={64} fs={40} pts={false} />) : empty}
          </div>
        </div>
      </Frame>
    );
  }

  const cols = 3, gap = 12;
  const inner = w - 120;
  const n = r.games.length;
  const rows = Math.max(1, Math.ceil(n / cols));
  const gh = Math.min(84, Math.floor((470 - (rows - 1) * gap) / rows));
  const gw = Math.floor((inner - (cols - 1) * gap) / cols);
  // Fill the space under the results with as many movers as fit above the footer.
  const mh = 64;
  const left = 1220 - 245 - rows * (gh + gap) - 80;
  const m = nightMovers(r.rows, Math.max(3, Math.min(10, Math.floor(left / (mh + 8)))));
  return (
    <Frame w={w} h={h} data={r.data} sys={sys} path={path}>
      <Title kicker={kicker} title="Who moved last night" size={92} />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 34, marginBottom: 12 }}>
        <Label>{`Results · ${sys.name} points earned`}</Label>
        <Label>{summary(r).toUpperCase()}</Label>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap }}>
        {r.games.map((g) => <Game key={g.id} g={g} logos={logos} w={gw} h={gh} />)}
      </div>
      <div style={{ display: "flex", marginTop: 34, marginBottom: 12 }}><Label>{`Biggest moves in the ${sys.name} table`}</Label></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {m.length ? m.map((x) => <MoverRow key={x.ab} r={x} logos={logos} h={mh} fs={42} />) : empty}
      </div>
    </Frame>
  );
}

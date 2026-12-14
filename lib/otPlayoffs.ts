import { xHandle } from "./handles";
import { cardTail } from "./cardUrl";
/* "Are OT/SO wins fool's gold?" analysis: NHL regular seasons 2005-06..2025-26 (2019-20 excluded)
   joined to every playoff series 2006..2026. Raw data + provenance in lib/data/ot-playoffs/. */
import raw from "./data/ot-playoffs/nhl.json";
import effects from "./data/ot-playoffs/model-effects.json";

export type EraId = "all" | "so" | "3v3";
export const ERAS: Record<EraId, { id: EraId; name: string; span: string; test: (y: number) => boolean }> = {
  all: { id: "all", name: "All 20 years", span: "2006-2026", test: () => true },
  so: { id: "so", name: "Shootout era", span: "2006-2015", test: (y) => y <= 2015 },
  "3v3": { id: "3v3", name: "3-on-3 era", span: "2016-2026", test: (y) => y >= 2016 },
};
export const isEra = (s: string | undefined): s is EraId => !!s && s in ERAS;

export const RESULTS = ["Out in round 1", "Out in round 2", "Lost conf. final", "Lost Cup Final", "Won the Cup"] as const;

export type TeamSeason = {
  year: number; team: string; name: string; gp: number; rw: number; otw: number; sow: number; otl: number; rl: number; gf: number; ga: number;
  ptsRank: number; rwRank: number; roundsWon: number; // -1 = missed playoffs
  w: number; xw: number; pts: number; share: number; ptsp: number; rwp: number; rowp: number; gdp: number; xwp: number;
};
export type Series = { year: number; round: number; winner: string; loser: string };

const fields = raw.fields as string[];
export const TEAMS: TeamSeason[] = (raw.teams as number[][]).map((a) => {
  const o = Object.fromEntries(fields.map((k, i) => [k, a[i]])) as Record<string, number | string>;
  const t = o as unknown as TeamSeason;
  t.name = (raw.names as Record<string, string>)[t.team] ?? t.team;
  t.w = t.rw + t.otw + t.sow; t.xw = t.otw + t.sow; t.pts = 2 * t.w + t.otl;
  t.share = t.xw / t.w; t.ptsp = t.pts / (2 * t.gp); t.rwp = t.rw / t.gp; t.rowp = (t.rw + t.otw) / t.gp;
  t.gdp = (t.gf - t.ga) / t.gp; t.xwp = t.xw / t.gp;
  return t;
});
export const SERIES: Series[] = (raw.series as [number, number, string, string][]).map(([year, round, winner, loser]) => ({ year, round, winner, loser }));

const key = (y: number, ab: string) => `${y}-${ab}`;
const BY = new Map(TEAMS.map((t) => [key(t.year, t.team), t]));
export const teamSeason = (y: number, ab: string) => BY.get(key(y, ab.toUpperCase()));
export const PLAYOFF_TEAMS = TEAMS.filter((t) => t.roundsWon >= 0);
export const slugOf = (t: TeamSeason) => `${t.year}-${t.team.toLowerCase()}`;
export function fromSlug(s: string) {
  const m = /^(\d{4})-([a-z]{3})$/.exec(s);
  return m ? teamSeason(+m[1], m[2]) : undefined;
}

/** League-wide share of wins that came after regulation (about 23%). */
export const LEAGUE_SHARE = TEAMS.reduce((s, t) => s + t.xw, 0) / TEAMS.reduce((s, t) => s + t.w, 0);

/** Top-8 in points% but 30%+ of wins after regulation. */
export const isFoolsGold = (t: TeamSeason) => t.roundsWon >= 0 && t.ptsRank <= 8 && t.share >= 0.3;

/** Series win % with +5 of each result per 82 GP vs an even opponent: [estimate, lo95, hi95]. */
export const EFFECTS = effects as Record<EraId, { rw: number[]; xw: number[]; otl: number[] }>;

export const PREDICTORS = [
  { k: "gdp", label: "Goal differential" },
  { k: "rwp", label: "Regulation wins" },
  { k: "rowp", label: "Reg + OT wins" },
  { k: "ptsp", label: "Points %" },
  { k: "xwp", label: "OT/SO wins" },
] as const;

export function seriesIn(era: EraId) { return SERIES.filter((s) => ERAS[era].test(s.year)); }

/** How often the team better on `k` in the regular season won the series (ties skipped). */
export function pickRate(era: EraId, k: (typeof PREDICTORS)[number]["k"]) {
  let n = 0, hit = 0;
  for (const s of seriesIn(era)) {
    const a = teamSeason(s.year, s.winner)![k], b = teamSeason(s.year, s.loser)![k];
    if (Math.abs(a - b) < 1e-9) continue;
    n++; if (a > b) hit++;
  }
  return { rate: hit / n, n };
}

const avgRounds = (a: TeamSeason[]) => a.reduce((s, t) => s + t.roundsWon, 0) / a.length;
const r1Rate = (a: TeamSeason[]) => a.filter((t) => t.roundsWon === 0).length / a.length;

export function terciles(era: EraId) {
  const p = PLAYOFF_TEAMS.filter((t) => ERAS[era].test(t.year)).sort((a, b) => a.share - b.share);
  const k = Math.floor(p.length / 3), lo = p.slice(0, k), hi = p.slice(p.length - k);
  return { low: { avg: avgRounds(lo), r1: r1Rate(lo), max: lo.at(-1)!.share, n: lo.length }, high: { avg: avgRounds(hi), r1: r1Rate(hi), min: hi[0].share, n: hi.length } };
}

export function foolsGold(era: EraId) {
  const inEra = PLAYOFF_TEAMS.filter((t) => ERAS[era].test(t.year));
  const list = inEra.filter(isFoolsGold).sort((a, b) => b.share - a.share);
  const grinders = inEra.filter((t) => t.ptsRank <= 8 && t.share < 0.18);
  return { list, r1: list.filter((t) => t.roundsWon === 0).length, avg: list.length ? avgRounds(list) : 0, grinders: grinders.length, grindersAvg: avgRounds(grinders) };
}

export function champions(era: EraId) {
  return seriesIn(era).filter((s) => s.round === 4).map((s) => teamSeason(s.year, s.winner)!).sort((a, b) => b.year - a.year);
}

export const seasonLabel = (y: number) => `${y - 1}-${String(y).slice(2)}`;
export const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
export const ord = (n: number) => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");

export function verdict(era: EraId) {
  const e = EFFECTS[era];
  if (era === "so") return { lead: "2006 to 2015:", text: `a regulation win was worth about three times an OT/SO win in predicting playoff series. Five extra regulation wins took a team to ${e.rw[0]}% in a series; five extra OT/SO wins, ${e.xw[0]}%.` };
  if (era === "3v3") return { lead: "Since 3-on-3:", text: `the gap is gone. Five extra regulation wins: ${e.rw[0]}%. Five extra OT/SO wins: ${e.xw[0]}%. 3-on-3 overtime seems to reward the same skilled players who win in the playoffs.` };
  return { lead: "The thesis held in the shootout era and broke in the 3-on-3 era.", text: `Across all 300 series, five extra regulation wins move a team to ${e.rw[0]}% in a series and five extra OT/SO wins to ${e.xw[0]}%, but nearly all of that gap comes from 2006 to 2015.` };
}

/** With `tag`, a current franchise is named by its X handle (for share text). */
export function teamCaption(t: TeamSeason, tag = false) {
  const h = tag ? xHandle(t.team) : undefined;
  return `The ${seasonLabel(t.year)} ${h ?? t.name}: ${t.pts} points (${ord(t.ptsRank)} in the NHL), ${pct(t.share)} of wins in OT or a shootout, ${ord(t.rwRank)} in regulation wins. Playoffs: ${RESULTS[t.roundsWon].toLowerCase()}. #NHL`;
}
export const VERDICT_CAPTION = `Were NHL overtime wins fool's gold? In the shootout era (2006-15), 5 extra regulation wins took a team to ${EFFECTS.so.rw[0]}% in a playoff series, 5 extra OT/SO wins only ${EFFECTS.so.xw[0]}%. Since 3-on-3 OT: ${EFFECTS["3v3"].rw[0]}% vs ${EFFECTS["3v3"].xw[0]}%. #NHL`;

export const BASE_PATH = "/nhl/insights/ot-wins";
export function otPath(v: { era?: EraId; team?: TeamSeason }) {
  if (v.team) return `${BASE_PATH}/team/${slugOf(v.team)}`;
  return v.era && v.era !== "all" ? `${BASE_PATH}/${v.era}` : BASE_PATH;
}
export function otCardPath(v: { team?: TeamSeason }, format: "og" | "post", download = false, ver?: string) {
  return `/api/insights/ot-wins/card/${v.team ? `team/${slugOf(v.team)}` : "verdict"}/${cardTail(format, download, ver)}`;
}

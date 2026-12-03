import type { LeagueData, LeagueDef, Team } from "../types";
import { sortBy } from "../standings";
import { NBA_CUSTOM, NBA_PRESETS, parseNbaSystem } from "./nba-systems";
import snapshot from "./nba-snapshot.json";

/*
 * NBA data: ESPN's public scoreboard, one request per game day (the date-range form of the endpoint 400s).
 * The NBA's own stats/cdn hosts refuse requests from cloud hosts, so they're not usable from Netlify.
 * Finished days are cached for a week, recent days for 30 minutes. Falls back to nba-snapshot.json.
 */
const SCOREBOARD = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=";
const SEASON_START = "2026-10-20";

/** One finished regular-season game. q = regulation quarter scores. */
export interface Game { d: string; h: string; a: string; hs: number; as: number; p: number; hq: number[]; aq: number[] }
interface Meta { name: string; short: string; color: string }

/** ESPN abbreviation → NBA abbreviation, conference, division. */
const TEAMS: Record<string, [string, "E" | "W", string]> = {
  BOS: ["BOS", "E", "Atlantic"], BKN: ["BKN", "E", "Atlantic"], NY: ["NYK", "E", "Atlantic"], PHI: ["PHI", "E", "Atlantic"], TOR: ["TOR", "E", "Atlantic"],
  CHI: ["CHI", "E", "Central"], CLE: ["CLE", "E", "Central"], DET: ["DET", "E", "Central"], IND: ["IND", "E", "Central"], MIL: ["MIL", "E", "Central"],
  ATL: ["ATL", "E", "Southeast"], CHA: ["CHA", "E", "Southeast"], MIA: ["MIA", "E", "Southeast"], ORL: ["ORL", "E", "Southeast"], WSH: ["WAS", "E", "Southeast"],
  DEN: ["DEN", "W", "Northwest"], MIN: ["MIN", "W", "Northwest"], OKC: ["OKC", "W", "Northwest"], POR: ["POR", "W", "Northwest"], UTAH: ["UTA", "W", "Northwest"],
  GS: ["GSW", "W", "Pacific"], LAC: ["LAC", "W", "Pacific"], LAL: ["LAL", "W", "Pacific"], PHX: ["PHX", "W", "Pacific"], SAC: ["SAC", "W", "Pacific"],
  DAL: ["DAL", "W", "Southwest"], HOU: ["HOU", "W", "Southwest"], MEM: ["MEM", "W", "Southwest"], NO: ["NOP", "W", "Southwest"], SA: ["SAS", "W", "Southwest"],
};
const ESPN_OF = Object.fromEntries(Object.entries(TEAMS).map(([e, [ab]]) => [ab, e.toLowerCase()]));
const logo = (ab: string) => `https://a.espncdn.com/i/teamlogos/nba/500/${ESPN_OF[ab]}.png`;

/** Count every counter a point system might weight. */
export function tally(games: Game[], meta: Record<string, Meta>): Team[] {
  const o: Record<string, Record<string, number>> = {};
  const pf: Record<string, number> = {}, pa: Record<string, number> = {};
  const blank = () => ({ rw: 0, otw: 0, otl: 0, rl: 0, w15: 0, l5: 0, qw: 0 });
  const add = (ab: string, us: number, them: number, ot: boolean, q: number[], tq: number[]) => {
    const c = (o[ab] ??= blank());
    pf[ab] = (pf[ab] ?? 0) + us;
    pa[ab] = (pa[ab] ?? 0) + them;
    const m = us - them;
    if (m > 0) c[ot ? "otw" : "rw"]++;
    else c[ot ? "otl" : "rl"]++;
    if (m >= 15) c.w15++;
    if (m < 0 && m >= -5) c.l5++;
    for (let i = 0; i < 4; i++) if ((q[i] ?? 0) > (tq[i] ?? 0)) c.qw++;
  };
  for (const g of games) {
    add(g.h, g.hs, g.as, g.p > 4, g.hq, g.aq);
    add(g.a, g.as, g.hs, g.p > 4, g.aq, g.hq);
  }
  return Object.values(TEAMS).map(([ab, conf, div]) => {
    const c = o[ab] ?? blank();
    const m = meta[ab] ?? { name: ab, short: ab, color: "#888888" };
    return {
      ab, name: m.name, short: m.short, conf, div,
      gp: c.rw + c.otw + c.otl + c.rl, gf: pf[ab] ?? 0, ga: pa[ab] ?? 0,
      color: m.color, logo: { light: logo(ab), dark: logo(ab) }, o: c,
    };
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Parse one ESPN scoreboard day into finished regular-season games (NBA Cup final excluded: it doesn't count). */
export function parseDay(json: any, d: string, meta: Record<string, Meta>): Game[] {
  const out: Game[] = [];
  for (const e of json.events ?? []) {
    const c = e.competitions?.[0];
    if (e.season?.type !== 2 || !c?.status?.type?.completed) continue;
    if ((c.notes ?? []).some((n: any) => /cup/i.test(n.headline ?? "") && /champion|final/i.test(n.headline ?? ""))) continue;
    const side = (ha: string) => c.competitors.find((x: any) => x.homeAway === ha);
    const h = side("home"), a = side("away");
    const ab = (x: any) => TEAMS[x.team.abbreviation]?.[0];
    if (!h || !a || !ab(h) || !ab(a)) continue;
    for (const x of [h, a]) meta[ab(x)] ??= { name: x.team.displayName, short: x.team.shortDisplayName ?? x.team.name, color: `#${x.team.color ?? "888888"}` };
    const qs = (x: any) => (x.linescores ?? []).slice(0, 4).map((l: any) => Number(l.value));
    out.push({ d, h: ab(h), a: ab(a), hs: Number(h.score), as: Number(a.score), p: Number(c.status.period), hq: qs(h), aq: qs(a) });
  }
  return out;
}

const etDate = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
function days(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = Date.parse(from + "T12:00:00Z"); t <= Date.parse(to + "T12:00:00Z"); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

export async function fetchSeason(): Promise<{ games: Game[]; meta: Record<string, Meta>; asOf: string }> {
  const today = etDate();
  const recent = new Set([today, etDate(Date.now() - 86_400_000), etDate(Date.now() - 2 * 86_400_000)]);
  const meta: Record<string, Meta> = {};
  const games: Game[] = [];
  const list = days(SEASON_START, today);
  for (let i = 0; i < list.length; i += 10) {
    const batch = await Promise.all(list.slice(i, i + 10).map(async (d) => {
      const res = await fetch(SCOREBOARD + d.replaceAll("-", ""), { next: { revalidate: recent.has(d) ? 1800 : 604800 }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`ESPN ${res.status} for ${d}`);
      return parseDay(await res.json(), d, meta);
    }));
    batch.forEach((g) => games.push(...g));
  }
  const asOf = games.reduce((m, g) => (g.d > m ? g.d : m), SEASON_START);
  return { games, meta, asOf };
}

async function load(): Promise<LeagueData> {
  try {
    const { games, meta, asOf } = await fetchSeason();
    if (games.length < 30) throw new Error("ESPN returned too few games");
    return { league: NBA, teams: tally(games, meta), asOf, live: true };
  } catch (e) {
    console.warn("Falling back to NBA snapshot:", e);
    return { league: NBA, teams: tally(snapshot.games as Game[], snapshot.meta), asOf: snapshot.asOf, live: false };
  }
}

const div = (name: string) => (t: Team) => t.div === name;
const wins = (t: Team) => t.o.rw + t.o.otw;

export const NBA: LeagueDef = {
  id: "nba",
  name: "NBA",
  season: "2026-27",
  base: { rw: 1, otw: 1 },
  perGame: true,
  scopes: [
    { id: "league", name: "NBA", long: "NBA", filter: () => true },
    { id: "east", name: "East", long: "Eastern Conference", filter: (t) => t.conf === "E" },
    { id: "west", name: "West", long: "Western Conference", filter: (t) => t.conf === "W" },
    { id: "atlantic", name: "Atlantic", long: "Atlantic Division", filter: div("Atlantic") },
    { id: "central", name: "Central", long: "Central Division", filter: div("Central") },
    { id: "southeast", name: "Southeast", long: "Southeast Division", filter: div("Southeast") },
    { id: "northwest", name: "Northwest", long: "Northwest Division", filter: div("Northwest") },
    { id: "pacific", name: "Pacific", long: "Pacific Division", filter: div("Pacific") },
    { id: "southwest", name: "Southwest", long: "Southwest Division", filter: div("Southwest") },
  ],
  /** Top 6 in each conference: the seeds that skip the play-in. */
  playoffs(teams, pts) {
    const inn = new Set<string>();
    for (const conf of ["E", "W"]) sortBy(teams.filter((t) => t.conf === conf), pts).slice(0, 6).forEach((t) => inn.add(t.ab));
    return inn;
  },
  load,
  presets: NBA_PRESETS,
  parseSystem: parseNbaSystem,
  custom: NBA_CUSTOM,
  parts: NBA_PRESETS[0].parts!,
  actualText: (t) => `${wins(t)}-${t.gp - wins(t)}`,
  actualLabel: "Record",
  barBy: "points",
  hashtag: "#NBA",
  notes: {
    source: (live) => (live ? "ESPN scoreboard" : "scoreboard snapshot"),
    tiebreak: "Ranked by points per game (the real table is win %, and teams have played different numbers of games). Ties broken by games played, regulation wins, then point differential.",
    playoffs: "a top-6 seed in each conference (skipping the play-in)",
  },
};

/* "Last night": one slate of games, and how it moved the alternate standings.
   The table before the slate comes from the league's standings for the previous day; the table after
   is that plus each game's result, so both sides are scored exactly the same way. */
import { type LeagueData, type LeagueDef, type Outcome, type Team, type Weights } from "./types";
import { points, sortBy } from "./standings";

/** How a game ended: in regulation, overtime or a shootout. */
export type End = "REG" | "OT" | "SO";

export interface NightGame {
  id: number;
  away: string;
  home: string;
  as: number;
  hs: number;
  end: End;
}

/** One slate: its date, the games and the standings going into it. */
export interface NightData {
  date: string;
  games: NightGame[];
  before: Team[];
}

export function outcomeFor(g: NightGame, ab: string): Outcome {
  const won = ab === g.home ? g.hs > g.as : g.as > g.hs;
  if (g.end === "REG") return won ? "rw" : "rl";
  if (g.end === "OT") return won ? "otw" : "otl";
  return won ? "sow" : "sol";
}

/** The standings after a slate: each team's record with that night's results added. */
export function applyGames(teams: Team[], games: NightGame[]): Team[] {
  const out = new Map(teams.map((t) => [t.ab, { ...t, o: { ...t.o } }]));
  for (const g of games) {
    for (const [ab, f, a] of [[g.away, g.as, g.hs], [g.home, g.hs, g.as]] as const) {
      const t = out.get(ab);
      if (!t) continue;
      t.o[outcomeFor(g, ab)]++;
      t.gp++;
      // Final scores credit a shootout winner with one goal, the same way the standings count it.
      t.gf += f;
      t.ga += a;
    }
  }
  return [...out.values()];
}

export interface NightRow extends Team {
  /** League-wide rank under the alternate system, before and after the slate. */
  before: number;
  after: number;
  /** positive = climbed */
  move: number;
  altBefore: number;
  altAfter: number;
  inBefore: boolean;
  inAfter: boolean;
  /** That night's game, if the team played. */
  game?: NightGame;
}

export interface NightGameRow extends NightGame {
  /** Points each side earned that night under the alternate system and under the league's own. */
  awayAlt: number;
  homeAlt: number;
  awayBase: number;
  homeBase: number;
}

export interface NightReport {
  date: string;
  games: NightGameRow[];
  /** Every team, in alternate-standings order after the slate. */
  rows: NightRow[];
  /** The standings after the slate, ready for the regular table and cards. */
  data: LeagueData;
}

export function nightReport(league: LeagueDef, night: NightData, w: Weights): NightReport {
  const after = applyGames(night.before, night.games);
  const alt = (t: Team) => points(t, w);
  const rank = (teams: Team[]) => new Map(sortBy(teams, alt).map((t, i) => [t.ab, i + 1]));
  const rb = rank(night.before), ra = rank(after);
  const pb = league.playoffs(night.before, alt), pa = league.playoffs(after, alt);
  const prev = new Map(night.before.map((t) => [t.ab, t]));
  const played = new Map<string, NightGame>();
  night.games.forEach((g) => { played.set(g.away, g); played.set(g.home, g); });
  const rows: NightRow[] = after.map((t) => ({
    ...t,
    before: rb.get(t.ab)!,
    after: ra.get(t.ab)!,
    move: rb.get(t.ab)! - ra.get(t.ab)!,
    altBefore: alt(prev.get(t.ab)!),
    altAfter: alt(t),
    inBefore: pb.has(t.ab),
    inAfter: pa.has(t.ab),
    game: played.get(t.ab),
  })).sort((a, b) => a.after - b.after);
  const pts = (x: Weights, g: NightGame, ab: string) => x[outcomeFor(g, ab)];
  const games = night.games.map((g) => ({
    ...g,
    awayAlt: pts(w, g, g.away), homeAlt: pts(w, g, g.home),
    awayBase: pts(league.base, g, g.away), homeBase: pts(league.base, g, g.home),
  }));
  return { date: night.date, games, rows, data: { league, teams: after, asOf: night.date, live: true } };
}

/** The teams whose alternate rank changed most, biggest moves first, climbers before fallers on ties. */
export function nightMovers(rows: NightRow[], n = 6): NightRow[] {
  return rows.filter((r) => r.move).sort((a, b) => Math.abs(b.move) - Math.abs(a.move) || b.move - a.move || a.after - b.after).slice(0, n);
}

/** Playoff spots that changed hands under the alternate system that night. */
export function nightSwaps(rows: NightRow[]) {
  return { in: rows.filter((r) => r.inAfter && !r.inBefore), out: rows.filter((r) => !r.inAfter && r.inBefore) };
}

export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T12:00:00Z"));

export const prevDay = (iso: string) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

/** Page for a night: the latest slate, or a fixed date (what share links use, so they keep showing the same night). */
export const nightPath = (league: string, system: string, date?: string) => `/${league}/${system}/last-night${date ? `/${date}` : ""}`;

/** Share image for a night. Dated, so the CDN and link previews can keep it. */
export const nightCardPath = (league: string, system: string, date: string, format: "og" | "post", download = false, ver?: string) =>
  `/api/night/${league}/${system}/${date}/${ver ? `v-${ver}/` : ""}${format}${download ? "-dl" : ""}.png`;

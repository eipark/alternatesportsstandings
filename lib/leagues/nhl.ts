import type { LeagueData, LeagueDef, Team } from "../types";
import { points, sortBy } from "../standings";
import { parseSystem, PRESETS } from "../systems";
import snapshot from "./nhl-snapshot.json";

const API = "https://api-web.nhle.com/v1/standings/now";
const logoUrl = (ab: string, v: "light" | "dark") => `https://assets.nhle.com/logos/nhl/svg/${ab}_${v}.svg`;

export const NHL_COLORS: Record<string, string> = {
  OTT: "#C52032", FLA: "#C8102E", TBL: "#002868", BOS: "#FFB81C", MTL: "#AF1E2D", BUF: "#003087", TOR: "#00205B", DET: "#CE1126",
  CAR: "#CC0000", NJD: "#CE1126", NYI: "#00539B", NYR: "#0038A8", WSH: "#C8102E", PHI: "#F74902", CBJ: "#002654", PIT: "#FCB514",
  MIN: "#154734", COL: "#6F263D", DAL: "#006847", NSH: "#FFB81C", UTA: "#71AFE5", WPG: "#041E42", STL: "#002F87", CHI: "#CF0A2C",
  EDM: "#FF4C00", VGK: "#B4975A", SEA: "#99D9D9", ANA: "#F47A38", CGY: "#C8102E", SJS: "#006D75", LAK: "#A2AAAD", VAN: "#00843D",
};

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Parse one element of api-web.nhle.com /v1/standings/now. */
export function fromApi(s: any): Team {
  const ab = s.teamAbbrev.default as string;
  const rw = s.regulationWins, row = s.regulationPlusOtWins;
  const sow = s.shootoutWins ?? s.wins - row;
  const sol = s.shootoutLosses ?? 0;
  return {
    ab,
    name: s.teamName.default,
    short: s.teamCommonName?.default ?? s.teamName.default.split(" ").slice(-1)[0],
    conf: s.conferenceAbbrev,
    div: s.divisionName,
    gp: s.gamesPlayed,
    gf: s.goalFor,
    ga: s.goalAgainst,
    color: NHL_COLORS[ab] ?? "#888888",
    logo: { light: s.teamLogo ?? logoUrl(ab, "light"), dark: s.teamLogoDark ?? logoUrl(ab, "dark") },
    o: { rw, otw: row - rw, sow, otl: s.otLosses - sol, sol, rl: s.losses },
  };
}

function fromSnapshot(): LeagueData {
  const teams: Team[] = snapshot.teams.map((t) => {
    const parts = t.name.split(" ");
    const short = ["Maple Leafs", "Red Wings", "Blue Jackets", "Golden Knights"].find((x) => t.name.endsWith(x)) ?? parts[parts.length - 1];
    return {
      ab: t.ab, name: t.name, short, conf: t.conf, div: t.div, gp: t.gp, gf: t.gf, ga: t.ga,
      color: NHL_COLORS[t.ab] ?? "#888888",
      logo: { light: logoUrl(t.ab, "light"), dark: logoUrl(t.ab, "dark") },
      o: { rw: t.rw, otw: t.row - t.rw, sow: t.w - t.row, otl: t.otl, sol: 0, rl: t.l },
    };
  });
  return { league: NHL, teams, asOf: snapshot.asOf, live: false };
}

async function load(): Promise<LeagueData> {
  try {
    const res = await fetch(API, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`NHL API ${res.status}`);
    const json = await res.json();
    const teams = (json.standings as any[]).map(fromApi);
    if (teams.length < 30) throw new Error("NHL API returned too few teams");
    const asOf = (json.standings[0]?.date as string) ?? String(json.standingsDateTimeUtc).slice(0, 10);
    return { league: NHL, teams, asOf, live: true };
  } catch (e) {
    console.warn("Falling back to NHL snapshot:", e);
    return fromSnapshot();
  }
}

const div = (name: string) => (t: Team) => t.div === name;

export const NHL: LeagueDef = {
  id: "nhl",
  name: "NHL",
  season: "2026-27",
  base: { rw: 2, otw: 2, sow: 2, otl: 1, sol: 1, rl: 0 },
  scopes: [
    { id: "league", name: "NHL", long: "NHL", filter: () => true },
    { id: "east", name: "East", long: "Eastern Conference", filter: (t) => t.conf === "E" },
    { id: "west", name: "West", long: "Western Conference", filter: (t) => t.conf === "W" },
    { id: "atlantic", name: "Atlantic", long: "Atlantic Division", filter: div("Atlantic") },
    { id: "metropolitan", name: "Metro", long: "Metropolitan Division", filter: div("Metropolitan") },
    { id: "central", name: "Central", long: "Central Division", filter: div("Central") },
    { id: "pacific", name: "Pacific", long: "Pacific Division", filter: div("Pacific") },
  ],
  /** Top 3 in each division plus 2 wild cards per conference. */
  playoffs(teams, pts) {
    const inn = new Set<string>();
    for (const conf of ["E", "W"]) {
      const c = teams.filter((t) => t.conf === conf);
      for (const d of new Set(c.map((t) => t.div))) sortBy(c.filter((t) => t.div === d), pts).slice(0, 3).forEach((t) => inn.add(t.ab));
      sortBy(c.filter((t) => !inn.has(t.ab)), pts).slice(0, 2).forEach((t) => inn.add(t.ab));
    }
    return inn;
  },
  load,
  presets: PRESETS,
  parseSystem,
  custom: [["rw", "Reg win"], ["otw", "OT/SO win"], ["otl", "OT/SO loss"], ["rl", "Reg loss"]],
  parts: [
    { label: "Reg wins", abbr: "RW", keys: ["rw"], color: "#4f86ff" },
    { label: "OT/SO wins", abbr: "OT/SO W", keys: ["otw", "sow"], color: "#8fb0ff" },
    { label: "OT/SO losses", abbr: "OT/SO L", keys: ["otl", "sol"], color: "#ff9aa2" },
    { label: "Reg losses", abbr: "RL", keys: ["rl"], color: "#ff4d5a", hideS: true },
  ],
  actualText: (t) => String(points(t, NHL.base)),
  actualLabel: "Actual points",
  barBy: "games",
  hashtag: "#NHL",
  notes: {
    source: (live) => (live ? "NHL standings API" : "standings snapshot"),
    tiebreak: "Ties broken by games played, regulation wins, then goal differential.",
    playoffs: "the NHL format: top 3 in each division plus 2 wild cards per conference",
  },
  moverNote: (t) => `${t.o.rw} of ${t.o.rw + t.o.otw + t.o.sow} wins in regulation`,
};

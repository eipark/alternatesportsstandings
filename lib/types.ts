/** Every game a team plays ends in exactly one of these outcomes. */
export type Outcome = "rw" | "otw" | "sow" | "otl" | "sol" | "rl";
export const OUTCOMES: Outcome[] = ["rw", "otw", "sow", "otl", "sol", "rl"];
export const OUTCOME_LABEL: Record<Outcome, string> = {
  rw: "Regulation win",
  otw: "OT win",
  sow: "Shootout win",
  otl: "OT loss",
  sol: "Shootout loss",
  rl: "Regulation loss",
};

export type Weights = Record<Outcome, number>;

export interface Team {
  ab: string;
  name: string;
  short: string; // e.g. "Lightning"
  conf: string; // "E" | "W"
  div: string;
  gp: number;
  gf: number;
  ga: number;
  color: string;
  /** Logo for light backgrounds and for dark backgrounds (absolute URLs, usually SVG). */
  logo?: { light: string; dark: string };
  o: Record<Outcome, number>;
}

export interface LeagueData {
  league: LeagueDef;
  teams: Team[];
  asOf: string; // ISO date
  live: boolean;
}

export interface Scope {
  id: string;
  name: string;
  long: string;
  filter: (t: Team) => boolean;
}

export interface LeagueDef {
  id: string;
  name: string;
  season: string;
  /** The league's real point system. */
  base: Weights;
  scopes: Scope[];
  /** Returns the set of team abbreviations in a playoff spot. */
  playoffs: (teams: Team[], points: (t: Team) => number) => Set<string>;
  load: () => Promise<LeagueData>;
  /** The most recent finished slate of games (or the one on `date`), with the standings going into it. Null if unavailable. */
  night?: (date?: string) => Promise<import("./night").NightData | null>;
}

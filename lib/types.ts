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

/** Points per counter. NHL counters are the six outcomes above; other leagues define their own (see LeagueDef.parts). */
export type Weights = Record<string, number>;

export interface PointSystem {
  slug: string;
  name: string;
  headline: string;
  blurb: string;
  w: Weights;
  /** One-line rule summary for share-card footers. */
  footer: string;
  /** Breakdown shown in tables and cards; defaults to the league's. */
  parts?: Part[];
}

/** A group of counters shown as one column / bar segment, e.g. "OT/SO W" = otw + sow. */
export interface Part {
  label: string;
  abbr: string;
  keys: string[];
  /** Bar/legend colour on share cards. */
  tone: "up" | "upSoft" | "downSoft" | "down";
  /** Hide the table column on phones. */
  hideS?: boolean;
}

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
  /** Counters: outcome counts (NHL) or any per-team tallies a league defines (NBA: margins, quarters). */
  o: Record<string, number>;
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
  presets: PointSystem[];
  parseSystem: (slug: string) => PointSystem | null;
  /** Fields of the Custom picker; the slug is their values joined with "-". */
  custom: [key: string, label: string][];
  parts: Part[];
  /** Rank by points per game (NBA: teams play unequal games and the real table is win %) instead of total points. */
  perGame?: boolean;
  /** How the real standings figure is written: "45" (NHL points) or "14-7" (NBA record). */
  actualText: (t: Team) => string;
  actualLabel: string;
  /** Team-card bar: share of games (NHL) or of points (NBA, where parts overlap). */
  barBy: "games" | "points";
  hashtag: string;
  notes: { source: (live: boolean) => string; tiebreak: string; playoffs: string };
  /** Extra detail in the "Biggest movers" list. */
  moverNote?: (t: Team) => string;
}

import type { LeagueData, Team, Weights } from "./types";

export const points = (t: Team, w: Weights) => Object.entries(w).reduce((s, [k, v]) => s + (t.o[k] ?? 0) * v, 0);
export const wins = (t: Team) => (t.o.rw ?? 0) + (t.o.otw ?? 0) + (t.o.sow ?? 0);

/** Tiebreak: points (or points per game), fewer games played, regulation wins, goal/point differential. */
export function sortBy<T extends Team>(teams: T[], pts: (t: T) => number): T[] {
  return [...teams].sort((a, b) => pts(b) - pts(a) || a.gp - b.gp || b.o.rw - a.o.rw || b.gf - b.ga - (a.gf - a.ga) || a.ab.localeCompare(b.ab));
}

export interface Row extends Team {
  actual: number;
  alt: number;
  rankActual: number;
  rankAlt: number;
  actualText: string;
  /** Alt points as shown: a total, or points per game ("3.26") where the league ranks per game. */
  altText: string;
  /** positive = climbed */
  delta: number;
  inActual: boolean;
  inAlt: boolean;
}

export function standings(data: LeagueData, w: Weights, scopeId: string): Row[] {
  const { league } = data;
  const scope = league.scopes.find((s) => s.id === scopeId) ?? league.scopes[0];
  const rate = (t: Team, x: Weights) => (league.perGame ? points(t, x) / Math.max(1, t.gp) : points(t, x));
  const poA = league.playoffs(data.teams, (t) => rate(t, league.base));
  const poB = league.playoffs(data.teams, (t) => rate(t, w));
  const rows = data.teams.filter(scope.filter).map((t) => ({
    ...t,
    actual: points(t, league.base),
    alt: points(t, w),
    rankActual: 0,
    rankAlt: 0,
    actualText: league.actualText(t),
    altText: league.perGame ? (points(t, w) / Math.max(1, t.gp)).toFixed(2) : String(points(t, w)),
    delta: 0,
    inActual: poA.has(t.ab),
    inAlt: poB.has(t.ab),
  }));
  sortBy(rows, (t) => rate(t, league.base)).forEach((t, i) => (t.rankActual = i + 1));
  sortBy(rows, (t) => rate(t, w)).forEach((t, i) => (t.rankAlt = i + 1));
  rows.forEach((t) => (t.delta = t.rankActual - t.rankAlt));
  return rows.sort((a, b) => a.rankAlt - b.rankAlt);
}

export function movers(rows: Row[], n = 5): Row[] {
  return rows.filter((r) => r.delta).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.delta - a.delta).slice(0, n);
}

export function playoffSwaps(data: LeagueData, w: Weights) {
  const all = standings(data, w, data.league.scopes[0].id);
  const size: Record<string, number> = {};
  for (const r of all) if (r.inActual) size[r.conf] = (size[r.conf] ?? 0) + 1;
  return {
    in: all.filter((r) => r.inAlt && !r.inActual),
    out: all.filter((r) => !r.inAlt && r.inActual),
    size,
  };
}

export const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

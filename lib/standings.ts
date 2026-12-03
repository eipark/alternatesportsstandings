import { OUTCOMES, type LeagueData, type Team, type Weights } from "./types";

export const points = (t: Team, w: Weights) => OUTCOMES.reduce((s, k) => s + t.o[k] * w[k], 0);
export const wins = (t: Team) => t.o.rw + t.o.otw + t.o.sow;

/** NHL-style tiebreak: points, fewer games played, regulation wins, goal differential. */
export function sortBy<T extends Team>(teams: T[], pts: (t: T) => number): T[] {
  return [...teams].sort((a, b) => pts(b) - pts(a) || a.gp - b.gp || b.o.rw - a.o.rw || b.gf - b.ga - (a.gf - a.ga) || a.ab.localeCompare(b.ab));
}

export interface Row extends Team {
  actual: number;
  alt: number;
  rankActual: number;
  rankAlt: number;
  /** positive = climbed */
  delta: number;
  inActual: boolean;
  inAlt: boolean;
}

export function standings(data: LeagueData, w: Weights, scopeId: string): Row[] {
  const { league } = data;
  const scope = league.scopes.find((s) => s.id === scopeId) ?? league.scopes[0];
  const poA = league.playoffs(data.teams, (t) => points(t, league.base));
  const poB = league.playoffs(data.teams, (t) => points(t, w));
  const rows = data.teams.filter(scope.filter).map((t) => ({
    ...t,
    actual: points(t, league.base),
    alt: points(t, w),
    rankActual: 0,
    rankAlt: 0,
    delta: 0,
    inActual: poA.has(t.ab),
    inAlt: poB.has(t.ab),
  }));
  sortBy(rows, (t) => t.actual).forEach((t, i) => (t.rankActual = i + 1));
  sortBy(rows, (t) => t.alt).forEach((t, i) => (t.rankAlt = i + 1));
  rows.forEach((t) => (t.delta = t.rankActual - t.rankAlt));
  return rows.sort((a, b) => a.rankAlt - b.rankAlt);
}

export function movers(rows: Row[], n = 5): Row[] {
  return rows.filter((r) => r.delta).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.delta - a.delta).slice(0, n);
}

export function playoffSwaps(data: LeagueData, w: Weights) {
  const all = standings(data, w, data.league.scopes[0].id);
  return {
    in: all.filter((r) => r.inAlt && !r.inActual),
    out: all.filter((r) => !r.inAlt && r.inActual),
  };
}

export const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

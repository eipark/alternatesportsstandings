import { describe, expect, it } from "vitest";
import { fromApi } from "@/lib/leagues/nhl";
import { NHL } from "@/lib/leagues/nhl";
import { parseSystem, systemSlug } from "@/lib/systems";
import { points, standings, playoffSwaps } from "@/lib/standings";
import type { LeagueData, Team } from "@/lib/types";
import snapshot from "@/lib/leagues/nhl-snapshot.json";

const api = {
  teamAbbrev: { default: "CAR" }, teamName: { default: "Carolina Hurricanes" }, teamCommonName: { default: "Hurricanes" },
  conferenceAbbrev: "E", divisionName: "Metropolitan", gamesPlayed: 27, wins: 21, losses: 3, otLosses: 3,
  regulationWins: 20, regulationPlusOtWins: 21, shootoutWins: 0, shootoutLosses: 1, goalFor: 111, goalAgainst: 58, points: 45,
};

describe("fromApi", () => {
  it("splits games into outcomes that add up", () => {
    const t = fromApi(api);
    expect(t.o).toEqual({ rw: 20, otw: 1, sow: 0, otl: 2, sol: 1, rl: 3 });
    expect(Object.values(t.o).reduce((a, b) => a + b)).toBe(api.gamesPlayed);
    expect(points(t, NHL.base)).toBe(api.points);
  });
});

describe("systems", () => {
  it("parses presets and custom slugs", () => {
    expect(parseSystem("3-2-1-0")?.w).toEqual({ rw: 3, otw: 2, sow: 2, otl: 1, sol: 1, rl: 0 });
    expect(parseSystem("4-2-1-0")?.w.rw).toBe(4);
    expect(parseSystem("3-2-1-0-1-1")?.w.sow).toBe(1);
    expect(parseSystem("3-2-1")).toBeNull();
    expect(parseSystem("a-b-c-d")).toBeNull();
    expect(parseSystem("10-2-1-0")).toBeNull();
  });
  it("round-trips slugs", () => {
    expect(systemSlug(parseSystem("5-3-1-0")!.w)).toBe("5-3-1-0");
    expect(systemSlug(parseSystem("3-2-1-0-1-1")!.w)).toBe("3-2-1-0-1-1");
  });
});

describe("standings on the snapshot", () => {
  const teams: Team[] = snapshot.teams.map((t) => ({
    ab: t.ab, name: t.name, short: t.name, conf: t.conf, div: t.div, gp: t.gp, gf: t.gf, ga: t.ga, color: "#000",
    o: { rw: t.rw, otw: t.row - t.rw, sow: t.w - t.row, otl: t.otl, sol: 0, rl: t.l },
  }));
  const data: LeagueData = { league: NHL, teams, asOf: snapshot.asOf, live: false };
  const w = parseSystem("3-2-1-0")!.w;

  it("actual points match the published standings", () => {
    for (const t of snapshot.teams) expect(points(teams.find((x) => x.ab === t.ab)!, NHL.base)).toBe(2 * t.w + t.otl);
  });
  it("ranks the league and computes deltas", () => {
    const rows = standings(data, w, "league");
    expect(rows).toHaveLength(32);
    expect(rows[0].ab).toBe("CAR");
    expect(rows[0].alt).toBe(65);
    const nyr = rows.find((r) => r.ab === "NYR")!;
    expect([nyr.rankActual, nyr.rankAlt, nyr.delta]).toEqual([18, 14, 4]);
    expect(rows.reduce((s, r) => s + r.delta, 0)).toBe(0);
  });
  it("same system means no movement", () => {
    expect(standings(data, NHL.base, "league").every((r) => r.delta === 0)).toBe(true);
  });
  it("finds playoff swaps with 16 teams in", () => {
    expect([...NHL.playoffs(teams, (t) => points(t, w))]).toHaveLength(16);
    const s = playoffSwaps(data, w);
    expect(s.in.map((t) => t.ab).sort()).toEqual(["ANA", "NYR"]);
    expect(s.out.map((t) => t.ab).sort()).toEqual(["NYI", "SEA"]);
  });
});

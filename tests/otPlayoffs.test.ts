import { describe, expect, it } from "vitest";
import { SERIES, TEAMS, PLAYOFF_TEAMS, ERAS, pickRate, foolsGold, champions, fromSlug, terciles, LEAGUE_SHARE } from "@/lib/otPlayoffs";

describe("OT/SO playoff dataset", () => {
  it("has 15 series a year for 20 playoffs, 2020 excluded", () => {
    const years = [...new Set(SERIES.map((s) => s.year))];
    expect(years).toHaveLength(20);
    expect(years).not.toContain(2020);
    for (const y of years) expect(SERIES.filter((s) => s.year === y)).toHaveLength(15);
  });
  it("brackets chain: each round's teams are the previous round's winners", () => {
    for (const y of new Set(SERIES.map((s) => s.year))) for (const r of [2, 3, 4]) {
      const prev = SERIES.filter((s) => s.year === y && s.round === r - 1).map((s) => s.winner).sort();
      const cur = SERIES.filter((s) => s.year === y && s.round === r).flatMap((s) => [s.winner, s.loser]).sort();
      expect(cur).toEqual(prev);
    }
  });
  it("standings add up and every series team has a season row", () => {
    for (const t of TEAMS) expect(t.rw + t.otw + t.sow + t.otl + t.rl).toBe(t.gp);
    for (const s of SERIES) { expect(fromSlug(`${s.year}-${s.winner.toLowerCase()}`)).toBeTruthy(); expect(fromSlug(`${s.year}-${s.loser.toLowerCase()}`)).toBeTruthy(); }
    expect(PLAYOFF_TEAMS).toHaveLength(320);
  });
  it("reproduces the published headline numbers", () => {
    expect(pickRate("all", "rwp").rate).toBeCloseTo(0.567, 3);
    expect(pickRate("all", "ptsp").rate).toBeCloseTo(0.561, 3);
    expect(pickRate("all", "gdp").rate).toBeCloseTo(0.601, 3);
    const fg = foolsGold("all");
    expect(fg.list).toHaveLength(15);
    expect(fg.r1).toBe(9);
    expect(champions("all")).toHaveLength(20);
    expect(champions("all")[0].team).toBe("CAR");
    expect(LEAGUE_SHARE).toBeGreaterThan(0.22);
    expect(terciles("so").high.n).toBe(Math.floor(160 / 3));
    expect(Object.keys(ERAS)).toEqual(["all", "so", "3v3"]);
  });
});

import { describe, expect, it } from "vitest";
import { NBA, parseDay, tally, type Game } from "@/lib/leagues/nba";
import { parseNbaSystem } from "@/lib/leagues/nba-systems";
import { points, standings } from "@/lib/standings";
import snap from "@/lib/leagues/nba-snapshot.json";

const g = (h: string, a: string, hs: number, as: number, p = 4, hq = [30, 30, 30, 30], aq = [25, 25, 25, 25]): Game => ({ d: "2026-11-01", h, a, hs, as, p, hq, aq });

describe("NBA tally", () => {
  it("counts outcomes, margins and quarters", () => {
    const teams = tally([g("BOS", "NYK", 120, 100), g("NYK", "BOS", 110, 107, 5, [20, 30, 25, 27], [30, 20, 25, 27])], {});
    const bos = teams.find((t) => t.ab === "BOS")!, nyk = teams.find((t) => t.ab === "NYK")!;
    expect(bos.o).toMatchObject({ rw: 1, otw: 0, otl: 1, rl: 0, w15: 1, l5: 1, qw: 5 });
    expect(nyk.o).toMatchObject({ rw: 0, otw: 1, otl: 0, rl: 1, w15: 0, l5: 0, qw: 1 });
    expect(bos.gp).toBe(2);
    expect(NBA.actualText(bos)).toBe("1-1");
  });
  it("parses an ESPN day and skips unfinished games", () => {
    const team = (abbreviation: string) => ({ abbreviation, displayName: abbreviation, shortDisplayName: abbreviation, color: "000000" });
    const ev = (done: boolean) => ({
      season: { type: 2 },
      competitions: [{ status: { period: 4, type: { completed: done } }, notes: [], competitors: [
        { homeAway: "home", score: "100", team: team("GS"), linescores: [{ value: 25 }, { value: 25 }, { value: 25 }, { value: 25 }] },
        { homeAway: "away", score: "90", team: team("SA"), linescores: [{ value: 20 }, { value: 25 }, { value: 20 }, { value: 25 }] },
      ] }],
    });
    const games = parseDay({ events: [ev(true), ev(false)] }, "2026-11-01", {});
    expect(games).toEqual([{ d: "2026-11-01", h: "GSW", a: "SAS", hs: 100, as: 90, p: 4, hq: [25, 25, 25, 25], aq: [20, 25, 20, 25] }]);
  });
});

describe("NBA systems", () => {
  it("parses presets and custom slugs", () => {
    expect(parseNbaSystem("rugby")?.w).toEqual({ rw: 4, otw: 4, w15: 1, l5: 1 });
    expect(parseNbaSystem("4-2-1-0")?.w).toEqual({ rw: 4, otw: 2, otl: 1, rl: 0 });
    expect(parseNbaSystem("3-2-1-0-1-1")).toBeNull();
    expect(parseNbaSystem("nope")).toBeNull();
  });
});

describe("NBA standings on the snapshot", () => {
  const data = { league: NBA, teams: tally(snap.games as Game[], snap.meta), asOf: snap.asOf, live: false };
  it("has all 30 teams and every game counted twice", () => {
    expect(data.teams).toHaveLength(30);
    expect(data.teams.reduce((s, t) => s + t.gp, 0)).toBe(snap.games.length * 2);
  });
  it("ranks actual standings by win %", () => {
    const rows = standings(data, NBA.base, "league");
    const pct = rows.map((r) => points(r, NBA.base) / r.gp);
    for (let i = 1; i < pct.length; i++) expect(pct[i]).toBeLessThanOrEqual(pct[i - 1]);
    expect(rows.every((r) => r.delta === 0)).toBe(true);
  });
  it("gives 6 top seeds per conference", () => {
    const rows = standings(data, parseNbaSystem("quarters")!.w, "league");
    expect(rows.filter((r) => r.inAlt && r.conf === "E")).toHaveLength(6);
    expect(rows.filter((r) => r.inAlt && r.conf === "W")).toHaveLength(6);
  });
});

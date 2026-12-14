import { describe, expect, it } from "vitest";
import { NHL } from "@/lib/leagues/nhl";
import { parseSystem } from "@/lib/systems";
import { standings } from "@/lib/standings";
import { scopeCaption, teamCaption } from "@/lib/captions";
import { NHL_X } from "@/lib/handles";
import type { LeagueData, Team } from "@/lib/types";
import snapshot from "@/lib/leagues/nhl-snapshot.json";

const teams: Team[] = snapshot.teams.map((t) => ({
  ab: t.ab, name: t.name, short: t.name.split(" ").slice(-1)[0], conf: t.conf, div: t.div, gp: t.gp, gf: t.gf, ga: t.ga, color: "#000",
  o: { rw: t.rw, otw: t.row - t.rw, sow: t.w - t.row, otl: t.otl, sol: 0, rl: t.l },
}));
const data: LeagueData = { league: NHL, teams, asOf: snapshot.asOf, live: false };
const w = parseSystem("3-2-1-0")!.w;
const league = standings(data, w, "league");
const team = (ab: string) => league.find((t) => t.ab === ab)!;

describe("team captions", () => {
  it("says when a team moves into a playoff spot", () => {
    expect(teamCaption(team("NYR"), "If the NHL went 3-2-1-0")).toMatch(/up 4 spots from 18th\. They'd move into a playoff spot\.$/);
  });
  it("says when a team falls out", () => {
    expect(teamCaption(team("NYI"), "If the NHL went 3-2-1-0")).toMatch(/They'd fall out of a playoff spot\.$/);
  });
  it("says when nothing changes", () => {
    expect(teamCaption(team("CAR"), "If the NHL went 3-2-1-0")).toMatch(/rank 1st in the league\. They'd still hold a playoff spot\.$/);
    expect(teamCaption(team("VAN"), "If the NHL went 3-2-1-0")).toMatch(/They'd still miss the playoffs\.$/);
  });
});

describe("scope captions", () => {
  it("names teams moving in and out across the league", () => {
    const c = scopeCaption(league, "NHL", "If the NHL went 3-2-1-0");
    expect(c).toBe("If the NHL went 3-2-1-0, the New York Rangers would climb 4 spots in the NHL (18th → 14th). The Rangers and Ducks would move into playoff spots and the Islanders and Kraken would drop out.");
  });
  it("only mentions swaps inside the scope", () => {
    const c = scopeCaption(standings(data, w, "metropolitan"), "Metropolitan Division", "If the NHL went 3-2-1-0");
    expect(c).toContain("The Rangers would move into a playoff spot and the Islanders would drop out.");
    expect(scopeCaption(standings(data, w, "atlantic"), "Atlantic Division", "If the NHL went 3-2-1-0")).toMatch(/No team moves into or out of a playoff spot\.$/);
  });
  it("fits in a post with a link", () => {
    for (const s of NHL.scopes) expect(scopeCaption(standings(data, w, s.id), s.long, "If the NHL went 3-2-1-0").length + 30).toBeLessThanOrEqual(280);
  });
});

describe("tagged share captions", () => {
  it("uses X handles instead of spelled-out names", () => {
    expect(teamCaption(team("NYR"), "If the NHL went 3-2-1-0", { tag: true })).toMatch(/^If the NHL went 3-2-1-0, @NYRangers would have /);
    expect(scopeCaption(league, "NHL", "If the NHL went 3-2-1-0", { tag: true })).toBe("If the NHL went 3-2-1-0, @NYRangers would climb 4 spots in the NHL (18th → 14th). @NYRangers and @AnaheimDucks would move into playoff spots and @NYIslanders and @SeattleKraken would drop out.");
  });
  it("has a handle for every NHL team and still fits in a post", () => {
    for (const t of league) expect(NHL_X[t.ab], t.ab).toBeTruthy();
    for (const s of NHL.scopes) expect(scopeCaption(standings(data, w, s.id), s.long, "If the NHL went 3-2-1-0", { tag: true }).length + 30).toBeLessThanOrEqual(280);
  });
});

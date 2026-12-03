import { describe, expect, it } from "vitest";
import { parseSystem, PRESETS } from "@/lib/systems";
import { faqFor, isIndexable, seoTitle, teamAnalysis, scopeAnalysis } from "@/lib/seo";
import { standings } from "@/lib/standings";
import { NHL } from "@/lib/leagues/nhl";
import snapshot from "@/lib/leagues/nhl-snapshot.json";
import type { LeagueData, Team } from "@/lib/types";

const teams: Team[] = snapshot.teams.map((t) => ({
  ab: t.ab, name: t.name, short: t.name.split(" ").pop()!, conf: t.conf, div: t.div, gp: t.gp, gf: t.gf, ga: t.ga, color: "#000",
  o: { rw: t.rw, otw: t.row - t.rw, sow: t.w - t.row, otl: t.otl, sol: 0, rl: t.l },
}));
const data: LeagueData = { league: NHL, teams, asOf: snapshot.asOf, live: false };

describe("seo copy", () => {
  it("indexes presets only", () => {
    for (const p of PRESETS) expect(isIndexable(p)).toBe(true);
    expect(isIndexable(parseSystem("4-2-1-0")!)).toBe(false);
  });
  it("titles match search phrasing", () => {
    expect(seoTitle("New York Rangers", parseSystem("2-2-0-0")!)).toBe("New York Rangers standings without the loser point");
    expect(seoTitle("NHL", parseSystem("3-2-1-0")!)).toBe("NHL standings under the 3-2-1 point system");
  });
  it("writes unique analysis for every team under every preset", () => {
    const seen = new Set<string>();
    for (const p of PRESETS) {
      const rows = standings(data, p.w, "league");
      for (const r of rows) {
        const text = teamAnalysis(r, p, data).join(" ");
        expect(text).toContain(r.name);
        expect(text).not.toMatch(/undefined|NaN/);
        seen.add(text);
      }
      expect(scopeAnalysis(rows, p, "NHL")).not.toMatch(/undefined|NaN/);
      expect(faqFor(p).length).toBeGreaterThanOrEqual(3);
    }
    expect(seen.size).toBe(PRESETS.length * teams.length);
  });
});

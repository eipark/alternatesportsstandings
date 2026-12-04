import { describe, expect, it } from "vitest";
import { gamesFromScore, NHL } from "@/lib/leagues/nhl";
import { applyGames, nightCardPath, nightMovers, nightPath, nightReport, outcomeFor, prevDay, type NightGame } from "@/lib/night";
import { nightCaption } from "@/lib/captions";
import { parseSystem } from "@/lib/systems";
import type { Team } from "@/lib/types";
import snapshot from "@/lib/leagues/nhl-snapshot.json";

const before: Team[] = snapshot.teams.map((t) => ({
  ab: t.ab, name: t.name, short: t.name.split(" ").slice(-1)[0], conf: t.conf, div: t.div, gp: t.gp, gf: t.gf, ga: t.ga, color: "#000",
  o: { rw: t.rw, otw: t.row - t.rw, sow: t.w - t.row, otl: t.otl, sol: 0, rl: t.l },
}));
const w = parseSystem("3-2-1-0")!.w;
const games: NightGame[] = [
  { id: 1, away: "NYR", home: "NYI", as: 4, hs: 1, end: "REG" },
  { id: 2, away: "SEA", home: "ANA", as: 3, hs: 2, end: "OT" },
  { id: 3, away: "VAN", home: "CGY", as: 2, hs: 3, end: "SO" },
];

describe("outcomes", () => {
  it("reads each side of a game", () => {
    expect([outcomeFor(games[0], "NYR"), outcomeFor(games[0], "NYI")]).toEqual(["rw", "rl"]);
    expect([outcomeFor(games[1], "SEA"), outcomeFor(games[1], "ANA")]).toEqual(["otw", "otl"]);
    expect([outcomeFor(games[2], "CGY"), outcomeFor(games[2], "VAN")]).toEqual(["sow", "sol"]);
  });
  it("adds a night's results to the records", () => {
    const after = applyGames(before, games);
    const t = (ab: string, list: Team[]) => list.find((x) => x.ab === ab)!;
    expect(t("NYR", after).o.rw).toBe(t("NYR", before).o.rw + 1);
    expect(t("NYR", after).gp).toBe(t("NYR", before).gp + 1);
    expect(t("NYR", after).gf - t("NYR", before).gf).toBe(4);
    expect(t("CGY", after).o.sow).toBe(t("CGY", before).o.sow + 1);
    expect(t("CAR", after)).toEqual(t("CAR", before));
    // The input is left alone.
    expect(t("NYR", before).gp).toBe(snapshot.teams.find((x) => x.ab === "NYR")!.gp);
  });
});

describe("night report", () => {
  const r = nightReport(NHL, { date: "2026-12-03", games, before }, w);
  it("scores each game both ways", () => {
    expect(r.games[0]).toMatchObject({ awayAlt: 3, homeAlt: 0, awayBase: 2, homeBase: 0 });
    expect(r.games[1]).toMatchObject({ awayAlt: 2, homeAlt: 1, awayBase: 2, homeBase: 1 });
  });
  it("ranks every team before and after", () => {
    expect(r.rows).toHaveLength(32);
    expect(r.rows.map((x) => x.after)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    const nyr = r.rows.find((x) => x.ab === "NYR")!;
    expect(nyr.altAfter - nyr.altBefore).toBe(3);
    expect(nyr.move).toBe(nyr.before - nyr.after);
    expect(r.rows.find((x) => x.ab === "CAR")!.game).toBeUndefined();
  });
  it("lists movers biggest first", () => {
    const m = nightMovers(r.rows);
    expect(m.length).toBeGreaterThan(0);
    for (let i = 1; i < m.length; i++) expect(Math.abs(m[i - 1].move)).toBeGreaterThanOrEqual(Math.abs(m[i].move));
  });
  it("writes a caption", () => {
    expect(nightCaption(r, "3-2-1-0")).toMatch(/^3 games on Thursday, Dec 3, scored 3-2-1-0: the .+ (climbed|fell) \d+ spots? to \d+\w\w in the league\./);
  });
});

describe("NHL score feed", () => {
  const g = (id: number, state: string, extra = {}) => ({
    id, gameType: 2, gameScheduleState: "OK", gameState: state,
    awayTeam: { abbrev: "FLA", score: 2 }, homeTeam: { abbrev: "TOR", score: 1 }, gameOutcome: { lastPeriodType: "SO" }, ...extra,
  });
  it("keeps final regular-season games and reads how they ended", () => {
    const out = gamesFromScore({ games: [g(1, "OFF"), g(2, "FINAL", { gameType: 1 })] });
    expect(out).toEqual({ games: [{ id: 1, away: "FLA", home: "TOR", as: 2, hs: 1, end: "SO" }], done: true });
  });
  it("is not done while a game is still on", () => {
    expect(gamesFromScore({ games: [g(1, "OFF"), g(2, "LIVE")] }).done).toBe(false);
    expect(gamesFromScore({ games: [] }).done).toBe(false);
  });
});

describe("paths", () => {
  it("builds page and image paths", () => {
    expect(nightPath("nhl", "3-2-1-0")).toBe("/nhl/3-2-1-0/last-night");
    expect(nightPath("nhl", "3-2-1-0", "2026-12-03")).toBe("/nhl/3-2-1-0/last-night/2026-12-03");
    expect(nightCardPath("nhl", "3-2-1-0", "2026-12-03", "post", true, "abc")).toBe("/api/night/nhl/3-2-1-0/2026-12-03/v-abc/post-dl.png");
    expect(prevDay("2026-12-01")).toBe("2026-11-30");
  });
});

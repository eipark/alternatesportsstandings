import type { Part, PointSystem, Weights } from "../types";

/*
 * NBA point systems. The NBA ranks by win %, so "actual" is wins and teams are ranked by points per game.
 * Every system is a weight per team counter (see nba.ts / tally):
 *   rw/otw/otl/rl  regulation or overtime win/loss
 *   w15            wins by 15 or more        l5   losses by 5 or fewer
 *   qw             regulation quarters won   (a tied quarter counts for no one)
 */

const HOCKEY_PARTS: Part[] = [
  { label: "Reg wins", abbr: "RW", keys: ["rw"], color: "#4f86ff" },
  { label: "OT wins", abbr: "OT W", keys: ["otw"], color: "#8fb0ff" },
  { label: "OT losses", abbr: "OT L", keys: ["otl"], color: "#ff9aa2" },
  { label: "Reg losses", abbr: "RL", keys: ["rl"], color: "#ff4d5a", hideS: true },
];
const WL: Part[] = [
  { label: "Wins", abbr: "W", keys: ["rw", "otw"], color: "#4f86ff" },
  { label: "Losses", abbr: "L", keys: ["rl", "otl"], color: "#ff4d5a", hideS: true },
];

const sys = (p: PointSystem) => p;

export const NBA_PRESETS: PointSystem[] = [
  sys({
    slug: "3-2-1-0", name: "Hockey points", headline: "If the NBA used hockey points",
    blurb: "3 points for a regulation win, 2 for an overtime win, 1 for an overtime loss.",
    w: { rw: 3, otw: 2, otl: 1, rl: 0 }, footer: "3 reg win · 2 OT win · 1 OT loss · 0 reg loss", parts: HOCKEY_PARTS,
  }),
  sys({
    slug: "rugby", name: "Rugby bonus", headline: "If the NBA used rugby bonus points",
    blurb: "4 points for a win, a bonus point for winning by 15 or more, and a bonus point for losing by 5 or fewer.",
    w: { rw: 4, otw: 4, w15: 1, l5: 1 }, footer: "4 per win · +1 win by 15+ · +1 loss by 5 or fewer",
    parts: [WL[0], { label: "Blowout bonus", abbr: "15+ W", keys: ["w15"], color: "#8fb0ff" }, { label: "Close-loss bonus", abbr: "Close L", keys: ["l5"], color: "#ff9aa2" }, WL[1]],
  }),
  sys({
    slug: "quarters", name: "Every quarter counts", headline: "If every NBA quarter counted",
    blurb: "A point for every quarter you win, plus 2 for winning the game. Up to 6 a night.",
    w: { qw: 1, rw: 2, otw: 2 }, footer: "1 per quarter won · +2 per win",
    parts: [WL[0], { label: "Quarters won", abbr: "Q won", keys: ["qw"], color: "#8fb0ff" }, WL[1]],
  }),
  sys({
    slug: "3-1-1-0", name: "OT is a draw", headline: "If NBA overtime ended in a tie",
    blurb: "Win in regulation for 3. A game that goes to overtime counts as a draw worth 1 to each side.",
    w: { rw: 3, otw: 1, otl: 1, rl: 0 }, footer: "3 reg win · 1 each for an OT game · 0 reg loss", parts: HOCKEY_PARTS,
  }),
];

export const NBA_CUSTOM: [string, string][] = [["rw", "Reg win"], ["otw", "OT win"], ["otl", "OT loss"], ["rl", "Reg loss"]];

export function parseNbaSystem(slug: string): PointSystem | null {
  const preset = NBA_PRESETS.find((p) => p.slug === slug);
  if (preset) return preset;
  const n = slug.split("-").map(Number);
  if (n.length !== 4 || n.some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return null;
  const w: Weights = { rw: n[0], otw: n[1], otl: n[2], rl: n[3] };
  const pt = (x: number) => `${x} point${x === 1 ? "" : "s"}`;
  return {
    slug, name: slug, headline: `If the NBA went ${slug}`,
    blurb: `Regulation win ${pt(w.rw)}, overtime win ${pt(w.otw)}, overtime loss ${pt(w.otl)}, regulation loss ${pt(w.rl)}.`,
    w, footer: `${w.rw} reg win · ${w.otw} OT win · ${w.otl} OT loss · ${w.rl} reg loss`, parts: HOCKEY_PARTS,
  };
}

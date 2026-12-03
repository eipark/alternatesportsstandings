import { OUTCOMES, type PointSystem, type Weights } from "./types";

export type { PointSystem };

/* NHL point systems. Other leagues keep theirs next to their LeagueDef (e.g. leagues/nba-systems.ts). */

const w = (rw: number, otw: number, otl: number, rl: number, sow = otw, sol = otl): Weights => ({ rw, otw, sow, otl, sol, rl });

/** Short rule line for card footers. */
export function footer(s: Weights): string {
  return s.sow === s.otw && s.sol === s.otl ? `${s.rw} reg win · ${s.otw} OT/SO win · ${s.otl} OT/SO loss · ${s.rl} reg loss` : `${s.rw} reg W · ${s.otw} OT W · ${s.sow} SO W · ${s.otl} OT L · ${s.sol} SO L · ${s.rl} reg L`;
}

const sys = (p: Omit<PointSystem, "footer">): PointSystem => ({ ...p, footer: footer(p.w) });

export const PRESETS: PointSystem[] = ([
  { slug: "3-2-1-0", name: "3-2-1-0", headline: "If the NHL went 3-2-1-0", blurb: "3 points for a regulation win, 2 for an overtime or shootout win, 1 for an overtime or shootout loss.", w: w(3, 2, 1, 0) },
  { slug: "2-2-0-0", name: "No loser point", headline: "If the NHL killed the loser point", blurb: "A win is 2 points however it comes, and losing in overtime or a shootout earns nothing.", w: w(2, 2, 0, 0) },
  { slug: "3-1-1-0", name: "Soccer style", headline: "If the NHL scored like soccer", blurb: "Win in regulation for 3. Any game that goes past regulation counts as a draw worth 1 to each side.", w: w(3, 1, 1, 0) },
  { slug: "3-2-1-0-1-1", name: "Shootout is a draw", headline: "If shootouts didn't decide games", blurb: "3 for a regulation win, 2 for an overtime win, 1 for an overtime loss, and a shootout gives each side 1.", w: w(3, 2, 1, 0, 1, 1) },
] as Omit<PointSystem, "footer">[]).map(sys);

/** Slug order: rw-otw-otl-rl, optionally followed by sow-sol. */
export function parseSystem(slug: string): PointSystem | null {
  const preset = PRESETS.find((p) => p.slug === slug);
  if (preset) return preset;
  const n = slug.split("-").map((x) => Number(x));
  if (!(n.length === 4 || n.length === 6) || n.some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return null;
  const weights = n.length === 4 ? w(n[0], n[1], n[2], n[3]) : w(n[0], n[1], n[2], n[3], n[4], n[5]);
  const name = n.slice(0, 4).join("-");
  return sys({ slug, name, headline: `If the NHL went ${name}`, blurb: describe(weights), w: weights });
}

export function systemSlug(x: Weights): string {
  const base = [x.rw, x.otw, x.otl, x.rl];
  return x.sow === x.otw && x.sol === x.otl ? base.join("-") : [...base, x.sow, x.sol].join("-");
}

export function describe(x: Weights): string {
  const pt = (n: number) => `${n} point${n === 1 ? "" : "s"}`;
  const so = x.sow === x.otw && x.sol === x.otl ? "" : ` Shootout wins earn ${pt(x.sow)} and shootout losses ${pt(x.sol)}.`;
  return `Regulation win ${pt(x.rw)}, overtime win ${pt(x.otw)}, overtime loss ${pt(x.otl)}, regulation loss ${pt(x.rl)}.${so}`;
}

export const sameWeights = (a: Weights, b: Weights) => OUTCOMES.every((k) => a[k] === b[k]);

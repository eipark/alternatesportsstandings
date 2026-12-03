/* Search copy for the standings pages: titles that match how fans phrase these arguments
   ("Rangers standings without the loser point", "NHL standings 3-2-1 point system"),
   longer explanations, FAQs, and per-team analysis built from the team's own numbers. */
import { PRESETS, type PointSystem } from "./systems";
import { ord, wins, type Row } from "./standings";
import type { LeagueData } from "./types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alternatesportsstandings.com").replace(/\/$/, "");
export const abs = (path: string) => `${SITE_URL}${path}`;

/** Only the preset systems are indexable. Custom slugs are an endless URL space. */
export const isIndexable = (s: PointSystem) => PRESETS.some((p) => p.slug === s.slug);

export interface Faq { q: string; a: string }
interface SystemCopy {
  /** Completes "<subject> standings ___". */
  phrase: string;
  /** Short label for link lists, e.g. "without the loser point". */
  short: string;
  /** Heading for the explainer, e.g. "How 3-2-1-0 works". */
  how: string;
  about: string[];
  faq: Faq[];
}

const TIES =
  "Teams level on points are ordered by fewer games played, then more regulation wins, then goal differential, the same order the NHL uses for its first tiebreakers.";
const LOSER =
  "The NHL has given a point for an overtime loss since the 1999-2000 season, and since 2005-06 games still tied after overtime go to a shootout, where the loser gets a point too. So some games hand out 3 points and others only 2.";

const COPY: Record<string, SystemCopy> = {
  "3-2-1-0": {
    how: "How 3-2-1-0 works",
    phrase: "under the 3-2-1 point system",
    short: "3-2-1-0 (3 for a regulation win)",
    about: [
      "Under 3-2-1-0, a regulation win is worth 3 points, an overtime or shootout win 2, an overtime or shootout loss 1, and a regulation loss nothing. Every game hands out exactly 3 points, so no game is worth more than another.",
      "It is the system used in IIHF tournaments, including the Olympics, and by the PWHL, and it is the most common fix fans propose for the NHL. It rewards teams that win in 60 minutes, so clubs that pile up regulation wins climb and clubs that live in overtime slide.",
    ],
    faq: [
      { q: "What is the 3-2-1-0 point system?", a: "3 points for a regulation win, 2 for a win in overtime or a shootout, 1 for a loss in overtime or a shootout, and 0 for a regulation loss. Every game is worth 3 points in total." },
      { q: "Who uses 3-2-1-0?", a: "IIHF international tournaments, including the Olympic men's and women's hockey tournaments, and the PWHL. The NHL still uses 2 points for any win and 1 for an overtime or shootout loss." },
      { q: "Why do people want the NHL to switch?", a: `${LOSER} 3-2-1-0 makes every game worth the same and gives teams a reason to win before overtime.` },
    ],
  },
  "2-2-0-0": {
    how: "How standings without the loser point work",
    phrase: "without the loser point",
    short: "without the loser point",
    about: [
      "This version keeps the NHL's 2 points for a win, however it comes, and drops the point for losing in overtime or a shootout. A loss is a loss. It is how the standings would look if hockey scored like most other sports, ordered by wins.",
      `${LOSER} Removing that point hurts the teams that lose a lot of close games and helps the teams that win them or lose in regulation.`,
    ],
    faq: [
      { q: "What is the NHL loser point?", a: `The point a team gets for losing in overtime or a shootout. ${LOSER}` },
      { q: "Why do people call it the loser point?", a: "Because it rewards a loss. Critics say it inflates records, makes teams look closer to a playoff spot than they are, and encourages teams to play for overtime late in tied games." },
      { q: "Is this the same as ranking teams by wins?", a: "Almost. Each win is worth 2 points and nothing else counts, so the order matches total wins, with games played, regulation wins and goal differential breaking ties." },
    ],
  },
  "3-1-1-0": {
    how: "How soccer-style points work",
    phrase: "with soccer-style points (3-1-1)",
    short: "with soccer-style 3-1-1 points",
    about: [
      "Soccer gives 3 points for a win and 1 for a draw. Here a regulation win is worth 3, and any game that is tied after 60 minutes counts as a draw worth 1 point to each team, no matter who wins the overtime or shootout.",
      "It is the harshest version for teams that win a lot of overtime and shootout games, because those wins shrink from 2 points to 1. Teams that settle games in regulation gain the most.",
    ],
    faq: [
      { q: "How would soccer-style points work in hockey?", a: "3 points for a regulation win, 1 point to each team when a game is tied after regulation, and 0 for a regulation loss. Overtime and shootouts would still be played, but they wouldn't change the standings." },
      { q: "What's the difference from 3-2-1-0?", a: "Under 3-2-1-0 the overtime or shootout winner still gets an extra point. Under soccer-style points both teams get 1, so only regulation results separate teams." },
    ],
  },
  "3-2-1-0-1-1": {
    how: "How shootouts-as-ties scoring works",
    phrase: "if shootouts counted as ties",
    short: "if shootouts were ties",
    about: [
      "This starts from 3-2-1-0, with 3 points for a regulation win, 2 for an overtime win and 1 for an overtime loss, but treats a shootout as a tie worth 1 point to each team. Hockey decides the result; the skills contest doesn't.",
      "The NHL scrapped ties in 2005-06 when it added the shootout, and many fans think a breakaway contest shouldn't decide standings points. Teams with strong shootout records fall under this system, and teams that lose a lot of shootouts recover ground.",
    ],
    faq: [
      { q: "When did the NHL add the shootout?", a: "In the 2005-06 season, when it also got rid of ties. Games still tied after overtime go to a shootout, and the winner gets the extra point." },
      { q: "How does this system treat a shootout?", a: "As a tie. Both teams get 1 point, the same as each would get for an overtime loss under 3-2-1-0. Overtime wins still earn 2." },
    ],
  },
};

const UPDATES: Faq = {
  q: "How often are these standings updated?",
  a: "The site re-scores the current NHL standings about every 30 minutes, using each team's regulation wins, overtime and shootout wins, and losses.",
};

export function systemCopy(s: PointSystem): SystemCopy {
  const c = COPY[s.slug];
  if (c) return c;
  return {
    phrase: `under a ${s.name} point system`,
    short: `with ${s.name} points`,
    how: `How ${s.name} works`,
    about: [s.blurb, "Pick a preset above to compare with the systems fans argue about most."],
    faq: [],
  };
}

export const faqFor = (s: PointSystem): Faq[] => [...systemCopy(s).faq, { q: "How are ties in points broken?", a: TIES }, UPDATES];

export const seoTitle = (subject: string, s: PointSystem) => `${subject} standings ${systemCopy(s).phrase}`;

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "0%");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** League averages, for "compared with the NHL average" lines. */
function averages(data: LeagueData) {
  const n = data.teams.length || 1;
  const sum = (f: (t: LeagueData["teams"][number]) => number) => data.teams.reduce((a, t) => a + f(t), 0);
  const allWins = sum(wins);
  return {
    regShare: allWins ? sum((t) => t.o.rw) / allWins : 0,
    loserPts: sum((t) => t.o.otl + t.o.sol) / n,
    pastReg: sum((t) => t.o.otw + t.o.sow + t.o.otl + t.o.sol) / Math.max(1, sum((t) => t.gp)),
  };
}

/** Two or three paragraphs about one team under one system, built from its record. */
export function teamAnalysis(t: Row, s: PointSystem, data: LeagueData): string[] {
  const avg = averages(data);
  const o = t.o, w = wins(t), lp = o.otl + o.sol, past = o.otw + o.sow + o.otl + o.sol;
  const move = t.delta ? `${t.delta > 0 ? "up" : "down"} ${plural(Math.abs(t.delta), "spot")}` : "the same spot";
  const po = t.inAlt && !t.inActual ? "That would put them in a playoff spot they don't hold today." : !t.inAlt && t.inActual ? "That would knock them out of a playoff spot they hold today." : t.inAlt ? "They'd still be in a playoff spot." : "They'd still be outside the playoff spots.";
  const out: string[] = [
    `The ${t.name} are ${w}-${o.rl}-${lp} in ${t.gp} games, good for ${t.actual} points and ${ord(t.rankActual)} in the NHL. Re-scored ${systemCopy(s).phrase}, they'd have ${t.alt} points and rank ${ord(t.rankAlt)}, ${move}. ${po}`,
  ];
  const regShare = w ? o.rw / w : 0;
  const cmp = (a: number, b: number, more = "more", less = "fewer") => (Math.abs(a - b) < 0.5 ? "about the NHL average" : `${a > b ? more : less} than the NHL average of ${b.toFixed(1)}`);
  switch (s.slug) {
    case "2-2-0-0":
      out.push(`${plural(lp, "point")} in their total ${lp === 1 ? "comes" : "come"} from overtime and shootout losses, ${cmp(lp, avg.loserPts)}. Those are the points this system takes away, so the ${t.short} ${lp > avg.loserPts + 0.5 ? "lose more ground than most teams" : lp < avg.loserPts - 0.5 ? "hold up better than most teams" : "lose about as much as a typical team"}.`);
      break;
    case "3-2-1-0":
      out.push(`${o.rw} of their ${w} wins (${pct(o.rw, w)}) came in regulation, compared with ${Math.round(avg.regShare * 100)}% across the NHL. Each regulation win is worth an extra point here, so the ${t.short} ${regShare > avg.regShare + 0.03 ? "gain more than most teams" : regShare < avg.regShare - 0.03 ? "gain less than most teams" : "gain about as much as a typical team"}. Their ${plural(o.otw + o.sow, "overtime or shootout win")} and ${plural(lp, "overtime or shootout loss", "overtime or shootout losses")} keep their usual value.`);
      break;
    case "3-1-1-0":
      out.push(`${plural(past, "game")} of their ${t.gp} (${pct(past, t.gp)}) went past regulation, compared with ${Math.round(avg.pastReg * 100)}% of games league-wide. Under soccer-style points each one is a draw worth 1: their ${plural(o.otw + o.sow, "extra-time win")} shrink from 2 points to 1, while their ${plural(lp, "extra-time loss", "extra-time losses")} still earn 1.`);
      break;
    case "3-2-1-0-1-1":
      out.push(data.live
        ? `They're ${o.sow}-${o.sol} in shootouts this season. Treating each shootout as a tie gives both sides 1 point, so ${o.sow > o.sol ? `their shootout wins are worth less than they are today` : o.sow < o.sol ? `they get back some of what the shootout cost them` : `the shootout barely moves them`}. Their ${plural(o.rw, "regulation win")} count for 3.`
        : `They have ${plural(o.sow, "shootout win")} this season. Each one becomes a tie worth 1 point instead of a win, while their ${plural(o.rw, "regulation win")} count for 3.`);
      break;
    default:
      out.push(`Their record splits into ${o.rw} regulation wins, ${o.otw + o.sow} overtime or shootout wins, ${lp} overtime or shootout losses and ${o.rl} regulation losses. ${s.blurb}`);
  }
  return out;
}

/** One paragraph on who gains and loses across a scope. */
export function scopeAnalysis(rows: Row[], s: PointSystem, scopeLong: string): string {
  const up = [...rows].sort((a, b) => b.delta - a.delta)[0];
  const down = [...rows].sort((a, b) => a.delta - b.delta)[0];
  const moved = rows.filter((r) => r.delta).length;
  if (!moved) return `Re-scored ${systemCopy(s).phrase}, the ${scopeLong} order doesn't change. Every team keeps its spot.`;
  const parts = [`Re-scored ${systemCopy(s).phrase}, ${plural(moved, "team")} in the ${scopeLong} change places.`];
  if (up.delta > 0) parts.push(`The ${up.name} gain the most, climbing from ${ord(up.rankActual)} to ${ord(up.rankAlt)} with ${up.o.rw} regulation wins.`);
  if (down.delta < 0) parts.push(`The ${down.name} fall the furthest, from ${ord(down.rankActual)} to ${ord(down.rankAlt)}, with ${down.o.otw + down.o.sow + down.o.otl + down.o.sol} of their ${down.gp} games going past regulation.`);
  return parts.join(" ");
}

type Crumb = { name: string; path: string };
export const breadcrumbLd = (crumbs: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })),
});
export const faqLd = (faq: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

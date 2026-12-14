import { movers, ord, type Row } from "./standings";
import { nightMovers, nightSwaps, type NightReport } from "./night";
import { xHandle } from "./handles";

/** Share captions tag teams by their X handle; page text and link previews spell names out. */
export type CaptionOpts = { tag?: boolean };
type Named = { ab: string; name: string; short: string };
/** "the New York Rangers" or "@NYRangers". */
const full = (t: Named, o: CaptionOpts) => (o.tag && xHandle(t.ab)) || `the ${t.name}`;
/** Names for a list that gets one "the" in front ("the Rangers and Ducks"), or handles. */
const listOf = (ts: Named[], o: CaptionOpts) => {
  const tags = o.tag && ts.every((t) => xHandle(t.ab));
  return tags ? list(ts.map((t) => xHandle(t.ab)!)) : `the ${list(ts.map((t) => t.short))}`;
};

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
const spots = (n: number) => `${n} spot${n === 1 ? "" : "s"}`;

/** One line on what happens to a team's playoff spot. */
export function playoffLine(t: Row): string {
  if (t.inAlt && !t.inActual) return "They'd move into a playoff spot.";
  if (!t.inAlt && t.inActual) return "They'd fall out of a playoff spot.";
  return t.inAlt ? "They'd still hold a playoff spot." : "They'd still miss the playoffs.";
}

/** `headline` is the system's lead-in, e.g. "If the NHL went 3-2-1-0". */
export function teamCaption(t: Row, headline: string, o: CaptionOpts = {}): string {
  const move = t.delta ? `, ${t.delta > 0 ? "up" : "down"} ${spots(Math.abs(t.delta))} from ${ord(t.rankActual)}` : "";
  return `${headline}, ${full(t, o)} would have ${t.alt} points (not ${t.actual}) and rank ${ord(t.rankAlt)} in the league${move}. ${playoffLine(t)}`;
}

/** Caption for a league/conference/division view: the biggest mover, then who moves into or out of a playoff spot. */
export function scopeCaption(rows: Row[], scopeLong: string, headline: string, o: CaptionOpts = {}): string {
  const m = movers(rows, 1)[0];
  const lead = m
    ? `${headline}, ${full(m, o)} would ${m.delta > 0 ? "climb" : "fall"} ${spots(Math.abs(m.delta))} in the ${scopeLong} (${ord(m.rankActual)} → ${ord(m.rankAlt)}).`
    : `${headline}, the ${scopeLong} order wouldn't change.`;
  const inn = rows.filter((r) => r.inAlt && !r.inActual);
  const out = rows.filter((r) => !r.inAlt && r.inActual);
  if (!inn.length && !out.length) return `${lead} No team moves into or out of a playoff spot.`;
  const parts = [inn.length && `${listOf(inn, o)} would move into ${inn.length > 1 ? "playoff spots" : "a playoff spot"}`, out.length && `${listOf(out, o)} would drop out`].filter(Boolean);
  const s = parts.join(" and ");
  return `${lead} ${s[0].toUpperCase()}${s.slice(1)}.`;
}

const dayName = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

/** Caption for one night: the biggest move in the alternate table, then any playoff spot that changed hands. */
export function nightCaption(r: NightReport, systemName: string, o: CaptionOpts = {}): string {
  const n = r.games.length;
  const head = `${n} game${n === 1 ? "" : "s"} on ${dayName(r.date)}, scored ${systemName}:`;
  const m = nightMovers(r.rows, 1)[0];
  const lead = m
    ? `${full(m, o)} ${m.move > 0 ? "climbed" : "fell"} ${spots(Math.abs(m.move))} to ${ord(m.after)} in the league.`
    : "nobody changed places in the league.";
  const sw = nightSwaps(r.rows);
  const parts = [sw.in.length && `${listOf(sw.in, o)} moved into ${sw.in.length > 1 ? "playoff spots" : "a playoff spot"}`, sw.out.length && `${listOf(sw.out, o)} dropped out`].filter(Boolean) as string[];
  const po = parts.length ? ` ${parts.join(" and ").replace(/^./, (c) => c.toUpperCase())}.` : "";
  return `${head} ${lead}${po}`;
}

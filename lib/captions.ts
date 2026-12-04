import { movers, ord, type Row } from "./standings";
import { nightMovers, nightSwaps, type NightReport } from "./night";

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
const spots = (n: number) => `${n} spot${n === 1 ? "" : "s"}`;

/** One line on what happens to a team's playoff spot. */
export function playoffLine(t: Row): string {
  if (t.inAlt && !t.inActual) return "They'd move into a playoff spot.";
  if (!t.inAlt && t.inActual) return "They'd fall out of a playoff spot.";
  return t.inAlt ? "They'd still hold a playoff spot." : "They'd still miss the playoffs.";
}

/** `headline` is the system's lead-in, e.g. "If the NHL went 3-2-1-0". */
export function teamCaption(t: Row, headline: string): string {
  const move = t.delta ? `, ${t.delta > 0 ? "up" : "down"} ${spots(Math.abs(t.delta))} from ${ord(t.rankActual)}` : "";
  return `${headline}, the ${t.name} would have ${t.alt} points (not ${t.actual}) and rank ${ord(t.rankAlt)} in the league${move}. ${playoffLine(t)}`;
}

/** Caption for a league/conference/division view: the biggest mover, then who moves into or out of a playoff spot. */
export function scopeCaption(rows: Row[], scopeLong: string, headline: string): string {
  const m = movers(rows, 1)[0];
  const lead = m
    ? `${headline}, the ${m.name} would ${m.delta > 0 ? "climb" : "fall"} ${spots(Math.abs(m.delta))} in the ${scopeLong} (${ord(m.rankActual)} → ${ord(m.rankAlt)}).`
    : `${headline}, the ${scopeLong} order wouldn't change.`;
  const inn = rows.filter((r) => r.inAlt && !r.inActual).map((r) => r.short);
  const out = rows.filter((r) => !r.inAlt && r.inActual).map((r) => r.short);
  if (!inn.length && !out.length) return `${lead} No team moves into or out of a playoff spot.`;
  const parts = [inn.length && `the ${list(inn)} would move into ${inn.length > 1 ? "playoff spots" : "a playoff spot"}`, out.length && `the ${list(out)} would drop out`].filter(Boolean);
  const s = parts.join(" and ");
  return `${lead} ${s[0].toUpperCase()}${s.slice(1)}.`;
}

const dayName = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

/** Caption for one night: the biggest move in the alternate table, then any playoff spot that changed hands. */
export function nightCaption(r: NightReport, systemName: string): string {
  const n = r.games.length;
  const head = `${n} game${n === 1 ? "" : "s"} on ${dayName(r.date)}, scored ${systemName}:`;
  const m = nightMovers(r.rows, 1)[0];
  const lead = m
    ? `the ${m.name} ${m.move > 0 ? "climbed" : "fell"} ${spots(Math.abs(m.move))} to ${ord(m.after)} in the league.`
    : "nobody changed places in the league.";
  const sw = nightSwaps(r.rows);
  const parts = [sw.in.length && `the ${list(sw.in.map((t) => t.short))} moved into ${sw.in.length > 1 ? "playoff spots" : "a playoff spot"}`, sw.out.length && `the ${list(sw.out.map((t) => t.short))} dropped out`].filter(Boolean) as string[];
  const po = parts.length ? ` ${parts.join(" and ").replace(/^./, (c) => c.toUpperCase())}.` : "";
  return `${head} ${lead}${po}`;
}

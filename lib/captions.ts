import { movers, ord, type Row } from "./standings";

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
  return `${headline}, the ${t.name} ${t.actualText.includes("-") ? `would average ${t.altText} points a game from their ${t.actualText} record` : `would have ${t.alt} points (not ${t.actualText})`} and rank ${ord(t.rankAlt)} in the league${move}. ${playoffLine(t)}`;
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

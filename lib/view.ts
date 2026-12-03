import { getLeague } from "./leagues";

export type View = { kind: "scope"; scope: string } | { kind: "team"; team: string };

/** Parse /[league]/[system]/[...view] into something renderable, or null for a 404. */
export function resolve(leagueId: string, systemSlug: string, view: string[] = []) {
  const league = getLeague(leagueId);
  if (!league) return null;
  const system = league.parseSystem(systemSlug);
  if (!system) return null;
  let v: View = { kind: "scope", scope: league.scopes[0].id };
  if (view[0] === "team" && view[1]) v = { kind: "team", team: view[1].toUpperCase() };
  else if (view[0]) {
    if (!league.scopes.some((s) => s.id === view[0])) return null;
    v = { kind: "scope", scope: view[0] };
  }
  return { league, system, view: v };
}

export function viewPath(league: string, system: string, v: View) {
  if (v.kind === "team") return `/${league}/${system}/team/${v.team.toLowerCase()}`;
  return v.scope === "league" ? `/${league}/${system}` : `/${league}/${system}/${v.scope}`;
}

export function cardPath(league: string, system: string, v: View, format: "og" | "post" | "story", download = false) {
  const q = new URLSearchParams({ format });
  if (download) q.set("download", "1");
  const p = v.kind === "team" ? `team/${v.team.toLowerCase()}` : v.scope;
  return `/api/card/${league}/${system}/${p}?${q}`;
}

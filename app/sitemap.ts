import type { MetadataRoute } from "next";
import { LEAGUES } from "@/lib/leagues";
import { abs } from "@/lib/seo";
import { PRESETS } from "@/lib/systems";
import { viewPath } from "@/lib/view";
import { nightPath } from "@/lib/night";
import { ERAS, PLAYOFF_TEAMS, otPath, type EraId } from "@/lib/otPlayoffs";

export const revalidate = 3600;

/** Every indexable page: league hubs, each preset system by scope and by team, and the OT-wins study. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const out: MetadataRoute.Sitemap = [];
  for (const league of Object.values(LEAGUES)) {
    const data = await league.load();
    const lastModified = new Date(data.asOf + "T12:00:00Z");
    out.push({ url: abs(`/${league.id}`), lastModified, changeFrequency: "daily", priority: 1 });
    for (const p of PRESETS) {
      for (const sc of league.scopes) out.push({ url: abs(viewPath(league.id, p.slug, { kind: "scope", scope: sc.id })), lastModified, changeFrequency: "daily", priority: sc.id === "league" ? 0.9 : 0.7 });
      if (league.night) out.push({ url: abs(nightPath(league.id, p.slug)), lastModified, changeFrequency: "daily", priority: 0.8 });
      for (const t of data.teams) out.push({ url: abs(viewPath(league.id, p.slug, { kind: "team", team: t.ab })), lastModified, changeFrequency: "daily", priority: 0.8 });
    }
  }
  for (const era of Object.keys(ERAS)) out.push({ url: abs(otPath({ era: era as EraId })), changeFrequency: "monthly", priority: era === "all" ? 0.7 : 0.5 });
  for (const t of PLAYOFF_TEAMS) out.push({ url: abs(otPath({ team: t })), changeFrequency: "yearly", priority: 0.3 });
  return out;
}

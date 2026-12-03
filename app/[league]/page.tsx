import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Brand } from "@/components/Brand";
import { JsonLd } from "@/components/JsonLd";
import { Logo } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";
import { getLeague } from "@/lib/leagues";
import { breadcrumbLd, systemCopy } from "@/lib/seo";
import { movers, ord, playoffSwaps, standings } from "@/lib/standings";
import { PRESETS } from "@/lib/systems";
import { viewPath } from "@/lib/view";

export const revalidate = 1800;
type Props = { params: Promise<{ league: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const league = getLeague((await params).league);
  if (!league) return {};
  const title = `${league.name} standings under alternate point systems: 3-2-1, no loser point and more`;
  const description = `See the ${league.season} ${league.name} standings re-scored without the loser point, under 3-2-1-0, with soccer-style points, and with shootouts as ties. Every team, every division, updated through the season.`;
  return { title, description, alternates: { canonical: `/${league.id}` }, openGraph: { title, description, url: `/${league.id}` } };
}

/** The league hub: every point system, the biggest movers under each, and an index of team pages. */
export default async function LeagueHub({ params }: Props) {
  const league = getLeague((await params).league);
  if (!league) notFound();
  const data = await league.load();
  const base = standings(data, league.base, "league");
  const divs = [...new Set(base.map((t) => t.div))].sort();
  const sys = PRESETS.map((p) => {
    const rows = standings(data, p.w, "league");
    return { p, top: movers(rows, 1)[0], swaps: playoffSwaps(data, p.w) };
  });

  return (
    <>
      <div className="rink" />
      <header className="band">
        <div className="wrap">
          <div className="masthead"><Brand /></div>
          <h1>{league.name} alternate standings<span className="h1k">{league.season} standings re-scored under the point systems fans argue about</span></h1>
          <p className="sub">
            The {league.name} gives 2 points for any win and 1 for losing in overtime or a shootout. Change those numbers and the standings move. Pick a system to see the whole league re-ranked, or jump to your team.
          </p>
        </div>
      </header>
      <main className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <h2>Point systems</h2>
          <div className="hub-sys">
            {sys.map(({ p, top, swaps }) => (
              <Link key={p.slug} href={`/${league.id}/${p.slug}`} className="panel">
                <b>{league.name} standings {systemCopy(p).short}</b>
                <span className="sub">{p.blurb}</span>
                <p className="note">
                  {top ? `Biggest mover: ${top.name}, ${ord(top.rankActual)} → ${ord(top.rankAlt)}. ` : ""}
                  {swaps.in.length ? `Into the playoffs: ${swaps.in.map((t) => t.short).join(", ")}.` : "Same 16 playoff teams."}
                </p>
              </Link>
            ))}
          </div>

          <h2>Every team</h2>
          <p className="sub" style={{ marginBottom: 16 }}>Each team page shows its record re-scored, where it would rank, and whether it would make the playoffs.</p>
          {divs.map((d) => (
            <section key={d} style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 18 }}>{d} Division</h2>
              <ul className="links hub-teams">
                {base.filter((t) => t.div === d).map((t) => (
                  <li key={t.ab}>
                    <Link href={viewPath(league.id, PRESETS[0].slug, { kind: "team", team: t.ab })} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Logo team={t} h={22} />{t.name}</Link>
                    <small>{PRESETS.map((p, i) => <span key={p.slug}>{i ? " · " : ""}<Link href={viewPath(league.id, p.slug, { kind: "team", team: t.ab })} aria-label={`${t.name} standings ${systemCopy(p).short}`}>{p.name}</Link></span>)}</small>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {league.id === "nhl" && <p><Link className="insight" href="/nhl/insights/ot-wins">Do OT wins matter in the playoffs? →</Link></p>}
        </div>
      </main>
      <SiteFooter />
      <JsonLd data={breadcrumbLd([{ name: `${league.name} alternate standings`, path: `/${league.id}` }])} />
    </>
  );
}

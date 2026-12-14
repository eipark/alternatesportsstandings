import { SITE_X } from "@/lib/handles";
import { imageVersion } from "@/lib/brand";
import { Brand } from "@/components/Brand";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolve, viewPath, cardPath } from "@/lib/view";
import { nightPath } from "@/lib/night";
import { PRESETS } from "@/lib/systems";
import { movers, ord, playoffSwaps, standings, type Row } from "@/lib/standings";
import { SystemPicker } from "@/components/SystemPicker";
import { ShareBar } from "@/components/ShareBar";
import { Slope } from "@/components/Slope";
import { Logo } from "@/components/Logo";
import { scopeCaption, teamCaption } from "@/lib/captions";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/SiteFooter";
import { abs, breadcrumbLd, faqFor, faqLd, isIndexable, scopeAnalysis, seoTitle, systemCopy, teamAnalysis } from "@/lib/seo";

export const revalidate = 1800;

type Props = { params: Promise<{ league: string; system: string; view?: string[] }> };

const fmtDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league, system, view } = await params;
  const r = resolve(league, system, view);
  if (!r) return {};
  const data = await r.league.load();
  const v0 = r.view;
  const scopeLong = v0.kind === "scope" ? r.league.scopes.find((s) => s.id === v0.scope)!.long : "";
  const teamName = v0.kind === "team" ? data.teams.find((t) => t.ab === v0.team)?.name : undefined;
  if (v0.kind === "team" && !teamName) return {};
  const title = seoTitle(teamName ?? scopeLong, r.system);
  const path = viewPath(r.league.id, r.system.slug, r.view);
  const image = cardPath(r.league.id, r.system.slug, r.view, "og", false, imageVersion(data.asOf));
  // Link previews lead with the result, including who moves into or out of a playoff spot.
  const teamRow = v0.kind === "team" ? standings(data, r.system.w, "league").find((t) => t.ab === v0.team) : undefined;
  const description = teamRow
    ? teamCaption(teamRow, r.system.headline)
    : v0.kind === "scope"
      ? scopeCaption(standings(data, r.system.w, v0.scope), r.league.scopes.find((s) => s.id === v0.scope)!.long, r.system.headline)
      : r.system.blurb;
  return {
    title,
    description,
    alternates: { canonical: path },
    // Custom point systems are an endless URL space: let crawlers follow links but not index them.
    robots: isIndexable(r.system) ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: path, type: "website", siteName: "Alternate Sports Standings", images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", site: `@${SITE_X}`, title, description, images: [image] },
  };
}

export default async function Page({ params }: Props) {
  const { league: l, system: s, view: v } = await params;
  const r = resolve(l, s, v);
  if (!r) notFound();
  const { league, system, view } = r;
  const data = await league.load();
  const scopeId = view.kind === "scope" ? view.scope : "league";
  const rows = standings(data, system.w, scopeId);
  const team = view.kind === "team" ? standings(data, system.w, "league").find((t) => t.ab === view.team) : null;
  if (view.kind === "team" && !team) notFound();

  const path = viewPath(league.id, system.slug, view);
  const base = viewPath(league.id, "__SYS__", view);
  const teamHref = (ab: string) => viewPath(league.id, system.slug, { kind: "team", team: ab });
  const swaps = playoffSwaps(data, system.w);
  const m = movers(rows);
  const copy = systemCopy(system);
  const scopeLong = league.scopes.find((x) => x.id === scopeId)!.long;
  const all = team ? standings(data, system.w, "league") : null;
  const crumbs = [
    { name: `${league.name} alternate standings`, path: `/${league.id}` },
    { name: system.name, path: viewPath(league.id, system.slug, { kind: "scope", scope: "league" }) },
    ...(team ? [{ name: team.name, path }] : scopeId !== "league" ? [{ name: scopeLong, path }] : []),
  ];
  const faq = faqFor(system);
  // The same view under each preset system: the strongest internal links for "X standings under Y" searches.
  const others = PRESETS.filter((p) => p.slug !== system.slug).map((p) => {
    const r = team ? standings(data, p.w, "league").find((t) => t.ab === team.ab)! : null;
    return { p, href: viewPath(league.id, p.slug, view), r };
  });
  const rivals = team ? all!.filter((t) => t.div === team.div && t.ab !== team.ab) : [];
  let cap = team ? teamCaption(team, system.headline, { tag: true }) : scopeCaption(rows, league.scopes.find((x) => x.id === scopeId)!.long, system.headline, { tag: true });
  cap += ` #NHL`;

  return (
    <>
      <div className="rink" />
      <header className="band">
        <div className="wrap">
          <div className="masthead">
            <Brand />
            <div className="mh-r">
              {league.id === "nhl" && <Link className="insight desk" href="/nhl/insights/ot-wins">Do OT wins matter in the playoffs? →</Link>}
            </div>
          </div>
          <nav className="crumb" aria-label="Breadcrumb">{crumbs.map((c, i) => <span key={c.path}>{i > 0 && " / "}{i < crumbs.length - 1 ? <Link href={c.path}>{c.name}</Link> : c.name}</span>)}</nav>
          <h1 className={team ? "withlogo" : undefined}>
            {team && <Logo team={team} h={56} />}
            <span>{team ? team.name : system.headline}<span className="h1k">{team ? "" : `${scopeLong} `}standings {copy.phrase}, {league.season}</span></span>
          </h1>
          <p className="sub">
            {team ? `${system.headline}. ` : ""}{system.blurb} {data.live ? `Live ${league.season} standings, updated ${fmtDate(data.asOf)}.` : `${league.season} standings through ${fmtDate(data.asOf)}.`}
          </p>
          <SystemPicker presets={PRESETS.map(({ slug, name }) => ({ slug, name }))} current={system.slug} weights={system.w} base={base} />
        </div>
      </header>

      <main className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="viewbar">
          <nav className="tabs" aria-label="View">
            {league.scopes.map((sc) => (
              <Link key={sc.id} aria-current={view.kind === "scope" && view.scope === sc.id ? "page" : undefined} href={viewPath(league.id, system.slug, { kind: "scope", scope: sc.id })} scroll={false}>{sc.name}</Link>
            ))}
            {league.night && <Link href={nightPath(league.id, system.slug)}>Last night</Link>}
            {league.id === "nhl" && <Link className="tab-insight" href="/nhl/insights/ot-wins">OT wins →</Link>}
          </nav>
            <ShareBar path={path} caption={cap} imagePath={cardPath(league.id, system.slug, view, "post", false, imageVersion(data.asOf))} downloadPath={cardPath(league.id, system.slug, view, "post", true, imageVersion(data.asOf))} />
          </div>
          {team ? (
            <section className="grid">
              <div className="panel teamhero">
                <div className="pts">
                  <div><span>Actual</span><b className="mute">{team.actual}</b></div>
                  <div className="arrow">→</div>
                  <div><span>{system.name}</span><b>{team.alt}</b></div>
                </div>
                <p className="ranks">
                  {`${ord(team.rankActual)} → ${ord(team.rankAlt)} in the NHL. `}
                  {team.inAlt && !team.inActual ? <strong className="up">Into the playoffs.</strong> : !team.inAlt && team.inActual ? <strong className="down">Out of the playoffs.</strong> : team.inAlt ? "Still a playoff team." : "Still outside the playoffs."}
                </p>
                <table className="mini">
                  <tbody>
                    <tr><td>Regulation wins</td><td>{team.o.rw}</td></tr>
                    <tr><td>OT wins</td><td>{team.o.otw}</td></tr>
                    <tr><td>Shootout wins</td><td>{team.o.sow}</td></tr>
                    <tr><td>OT losses</td><td>{team.o.otl}</td></tr>
                    <tr><td>Shootout losses</td><td>{team.o.sol}</td></tr>
                    <tr><td>Regulation losses</td><td>{team.o.rl}</td></tr>
                  </tbody>
                </table>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="card" src={cardPath(league.id, system.slug, view, "post", false, imageVersion(data.asOf))} alt={`${team.name} share card`} width={1080} height={1350} />
            </section>
          ) : (
            <div className="grid">
              <section className="panel"><Slope rows={rows} altName={system.name} teamHref={teamHref} /></section>
              <aside>
                <h2>Biggest movers</h2>
                {m.length ? m.map((t) => (
                  <Link key={t.ab} href={teamHref(t.ab)} className="mv">
                    <Logo team={t} h={32} />
                    <div><b>{t.name}</b><small>{`${ord(t.rankActual)} → ${ord(t.rankAlt)} · ${t.actual} → ${t.alt} pts · ${t.o.rw} of ${t.o.rw + t.o.otw + t.o.sow} wins in regulation`}</small></div>
                    <span className={`d ${t.delta > 0 ? "up" : "down"}`}>{t.delta > 0 ? "▲" : "▼"}{Math.abs(t.delta)}</span>
                  </Link>
                )) : <p className="sub">No team changes places in this view.</p>}
                <h2 style={{ marginTop: 24 }}>Playoff picture</h2>
                {["E", "W"].map((c) => {
                  const inn = swaps.in.filter((t) => t.conf === c), out = swaps.out.filter((t) => t.conf === c);
                  return (
                    <p key={c} className="po"><b>{c === "E" ? "East" : "West"}:</b>{" "}
                      {inn.length + out.length ? <>{inn.map((t) => <Link key={t.ab} href={teamHref(t.ab)} className="tag in">▲ {t.ab} in</Link>)}{out.map((t) => <Link key={t.ab} href={teamHref(t.ab)} className="tag out">▼ {t.ab} out</Link>)}</> : "Same 8 teams make it."}
                    </p>
                  );
                })}
              </aside>
            </div>
          )}

          <section style={{ marginTop: 36 }}>
            <h2>{team ? "NHL standings" : `${league.scopes.find((x) => x.id === scopeId)!.long} standings`}</h2>
            <div className="scroll">
              <table>
                <thead><tr><th>#</th><th>Team</th><th className="hide-s">GP</th><th title="Regulation wins">RW</th><th title="Overtime and shootout wins">OT/SO W</th><th title="Overtime and shootout losses">OT/SO L</th><th className="hide-s" title="Regulation losses">RL</th><th>{system.name}</th><th>Actual</th><th>Rank Δ</th></tr></thead>
                <tbody>
                  {(team ? standings(data, system.w, "league") : rows).map((t) => (
                    <tr key={t.ab} className={team?.ab === t.ab ? "hl" : undefined}>
                      <td className={t.inAlt ? "inpo" : undefined} title={t.inAlt ? "Playoff spot" : undefined}>{t.rankAlt}</td>
                      <td className="tm"><Link href={teamHref(t.ab)}><Logo team={t} h={22} />{t.name}</Link></td>
                      <td className="hide-s">{t.gp}</td><td>{t.o.rw}</td><td>{t.o.otw + t.o.sow}</td><td>{t.o.otl + t.o.sol}</td><td className="hide-s">{t.o.rl}</td>
                      <td className="big">{t.alt}</td><td>{t.actual}</td>
                      <td className={`d ${t.delta > 0 ? "up" : t.delta < 0 ? "down" : "flat"}`}>{t.delta ? `${t.delta > 0 ? "▲" : "▼"}${Math.abs(t.delta)}` : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note">
              Data: {data.live ? "NHL standings API" : "standings snapshot"}. Ties broken by games played, regulation wins, then goal differential. A green bar beside the rank marks a playoff spot under {system.name} using the NHL format: top 3 in each division plus 2 wild cards per conference.
            </p>
          </section>

          <section className="seo">
            <div className="prose">
              <h2>{team ? `How the ${team.short} fare ${copy.phrase}` : copy.how}</h2>
              {team ? teamAnalysis(team, system, data).map((t, i) => <p key={i}>{t}</p>) : <p>{scopeAnalysis(rows, system, scopeLong)}</p>}
              {team && <h2>{copy.how}</h2>}
              {copy.about.map((t, i) => <p key={i}>{t}</p>)}
            </div>
            <div className="prose">
              <h2>{team ? `The ${team.short} under other point systems` : `${scopeLong} under other point systems`}</h2>
              <ul className="links">
                {others.map(({ p, href, r }) => (
                  <li key={p.slug}><Link href={href}>{team ? `${team.name} standings ${systemCopy(p).short}` : `${scopeLong} standings ${systemCopy(p).short}`}</Link>{r && <small>{` ${r.alt} pts, ${ord(r.rankAlt)} in the NHL`}</small>}</li>
                ))}
              </ul>
              {team && (
                <>
                  <h2>{`${team.div} Division rivals ${copy.phrase}`}</h2>
                  <ul className="links">
                    {rivals.map((t) => <li key={t.ab}><Link href={teamHref(t.ab)}>{t.name}</Link><small>{` ${t.alt} pts, ${ord(t.rankAlt)} in the NHL`}</small></li>)}
                  </ul>
                </>
              )}
              <h2>Questions</h2>
              {faq.map((f) => <details key={f.q} className="faq"><summary>{f.q}</summary><p>{f.a}</p></details>)}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
      <JsonLd data={[
        breadcrumbLd(crumbs),
        faqLd(faq),
        {
          "@context": "https://schema.org", "@type": "WebPage", url: abs(path), name: team ? `${team.name} standings ${copy.phrase}` : `${scopeLong} standings ${copy.phrase}`,
          dateModified: data.asOf, isPartOf: { "@type": "WebSite", name: "Alternate Sports Standings", url: abs("/") },
          ...(team ? { about: { "@type": "SportsTeam", name: team.name, sport: "Ice hockey", memberOf: { "@type": "SportsOrganization", name: "National Hockey League" } } } : {}),
        },
      ]} />
    </>
  );
}

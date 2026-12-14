import { SITE_X } from "@/lib/handles";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { imageVersion } from "@/lib/brand";
import { Brand } from "@/components/Brand";
import { Logo } from "@/components/Logo";
import { ShareBar } from "@/components/ShareBar";
import { SystemPicker } from "@/components/SystemPicker";
import { SiteFooter } from "@/components/SiteFooter";
import { getLeague } from "@/lib/leagues";
import { PRESETS, parseSystem } from "@/lib/systems";
import { ord } from "@/lib/standings";
import { nightCaption } from "@/lib/captions";
import { isIndexable } from "@/lib/seo";
import { viewPath } from "@/lib/view";
import { isDate, nightCardPath, nightMovers, nightPath, nightReport, nightSwaps } from "@/lib/night";

export const revalidate = 600;

type Props = { params: Promise<{ league: string; system: string; date?: string[] }> };

const longDay = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

async function load(p: Props["params"]) {
  const { league: l, system: s, date } = await p;
  const league = getLeague(l), system = parseSystem(s);
  if (!league?.night || !system || (date && (date.length > 1 || !isDate(date[0])))) return null;
  const fixed = date?.[0];
  const night = await league.night(fixed);
  return { league, system, fixed, report: night && night.games.length ? nightReport(league, night, system.w) : null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = await load(params);
  if (!x) return {};
  const { league, system, fixed, report } = x;
  const path = nightPath(league.id, system.slug, fixed);
  const title = report ? `${league.name} last night under ${system.name}: who moved (${longDay(report.date)})` : `${league.name} last night under ${system.name}`;
  if (!report) return { title, robots: { index: false, follow: true } };
  const description = nightCaption(report, system.name);
  const image = nightCardPath(league.id, system.slug, report.date, "og", false, imageVersion(report.date));
  return {
    title,
    description,
    alternates: { canonical: path },
    // The dated permalinks repeat the daily page: keep them out of the index.
    robots: fixed || !isIndexable(system) ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: path, type: "website", siteName: "Alternate Sports Standings", images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", site: `@${SITE_X}`, title, description, images: [image] },
  };
}

export default async function Page({ params }: Props) {
  const x = await load(params);
  if (!x) notFound();
  const { league, system, fixed, report: r } = x;
  if (fixed && !r) notFound();
  const teamHref = (ab: string) => viewPath(league.id, system.slug, { kind: "team", team: ab });
  const base = nightPath(league.id, "__SYS__", fixed);

  return (
    <>
      <div className="rink" />
      <header className="band">
        <div className="wrap">
          <div className="masthead"><Brand /></div>
          <nav className="crumb" aria-label="Breadcrumb">
            <Link href={`/${league.id}`}>{league.name} alternate standings</Link>{" / "}
            <Link href={viewPath(league.id, system.slug, { kind: "scope", scope: "league" })}>{system.name}</Link>{" / "}Last night
          </nav>
          <h1><span>Who moved last night<span className="h1k">{r ? `${league.name} games on ${longDay(r.date)}, scored ${system.name}` : `${league.name}, scored ${system.name}`}</span></span></h1>
          <p className="sub">{system.blurb} How the night&apos;s results changed the {system.name} table, and the points each team picked up.</p>
          <SystemPicker presets={PRESETS.map(({ slug, name }) => ({ slug, name }))} current={system.slug} weights={system.w} base={base} />
        </div>
      </header>

      <main className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="viewbar">
            <nav className="tabs" aria-label="View">
              <Link href={viewPath(league.id, system.slug, { kind: "scope", scope: "league" })}>Standings</Link>
              <Link aria-current="page" href={nightPath(league.id, system.slug)}>Last night</Link>
            </nav>
            {r && (
              <ShareBar
                path={nightPath(league.id, system.slug, r.date)}
                caption={`${nightCaption(r, system.name, { tag: true })} #NHL`}
                imagePath={nightCardPath(league.id, system.slug, r.date, "post", false, imageVersion(r.date))}
                downloadPath={nightCardPath(league.id, system.slug, r.date, "post", true, imageVersion(r.date))}
              />
            )}
          </div>
          {!r ? (
            <p className="sub" style={{ marginTop: 24 }}>No finished games to show yet. Check back after tonight&apos;s games.</p>
          ) : (
            <>
              <div className="grid">
                <section>
                  <h2>Biggest moves in the {system.name} table</h2>
                  {(() => {
                    const m = nightMovers(r.rows, 8);
                    return m.length ? m.map((t) => (
                      <Link key={t.ab} href={teamHref(t.ab)} className="mv">
                        <Logo team={t} h={32} />
                        <div><b>{t.name}</b><small>{`${ord(t.before)} → ${ord(t.after)} · ${t.altBefore} → ${t.altAfter} pts${t.game ? "" : " · didn't play"}`}</small></div>
                        <span className={`d ${t.move > 0 ? "up" : "down"}`}>{t.move > 0 ? "▲" : "▼"}{Math.abs(t.move)}</span>
                      </Link>
                    )) : <p className="sub">No team changed places in the league table.</p>;
                  })()}
                  {(() => {
                    const sw = nightSwaps(r.rows);
                    if (!sw.in.length && !sw.out.length) return null;
                    return (
                      <p className="po" style={{ marginTop: 16 }}><b>Playoff spots:</b>{" "}
                        {sw.in.map((t) => <Link key={t.ab} href={teamHref(t.ab)} className="tag in">▲ {t.ab} in</Link>)}
                        {sw.out.map((t) => <Link key={t.ab} href={teamHref(t.ab)} className="tag out">▼ {t.ab} out</Link>)}
                      </p>
                    );
                  })()}
                  <h2 style={{ marginTop: 28 }}>Results</h2>
                  <div className="scroll">
                    <table>
                      <thead><tr><th>Away</th><th>Home</th><th>Final</th><th>{system.name} pts</th><th>{league.name} pts</th></tr></thead>
                      <tbody>
                        {r.games.map((g) => (
                          <tr key={g.id}>
                            <td className="tm"><Link href={teamHref(g.away)}>{g.away} {g.as}</Link></td>
                            <td className="tm"><Link href={teamHref(g.home)}>{g.home} {g.hs}</Link></td>
                            <td>{g.end === "REG" ? "Reg" : g.end}</td>
                            <td className="big">{`${g.awayAlt}–${g.homeAlt}`}</td>
                            <td>{`${g.awayBase}–${g.homeBase}`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="card" src={nightCardPath(league.id, system.slug, r.date, "post", false, imageVersion(r.date))} alt={`Who moved in the ${system.name} standings on ${longDay(r.date)}`} width={1080} height={1350} />
              </div>

              <section style={{ marginTop: 36 }}>
                <h2>{system.name} standings after {longDay(r.date)}</h2>
                <div className="scroll">
                  <table>
                    <thead><tr><th>#</th><th>Team</th><th>Last night</th><th>{system.name}</th><th>Change</th></tr></thead>
                    <tbody>
                      {r.rows.map((t) => (
                        <tr key={t.ab}>
                          <td className={t.inAfter ? "inpo" : undefined} title={t.inAfter ? "Playoff spot" : undefined}>{t.after}</td>
                          <td className="tm"><Link href={teamHref(t.ab)}><Logo team={t} h={22} />{t.name}</Link></td>
                          <td>{t.game ? `${t.altAfter - t.altBefore > 0 ? "+" : ""}${t.altAfter - t.altBefore} pts` : "–"}</td>
                          <td className="big">{t.altAfter}</td>
                          <td className={`d ${t.move > 0 ? "up" : t.move < 0 ? "down" : "flat"}`}>{t.move ? `${t.move > 0 ? "▲" : "▼"}${Math.abs(t.move)}` : "–"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="note">Data: NHL scores and standings APIs. The table before the night is the NHL&apos;s standings for the day before, re-scored under {system.name}, with each result added. Ties broken by games played, regulation wins, then goal differential.</p>
              </section>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

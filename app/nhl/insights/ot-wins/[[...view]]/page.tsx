import { SITE_X } from "@/lib/handles";
import { imageVersion } from "@/lib/brand";
import { Brand } from "@/components/Brand";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ERAS, EFFECTS, PREDICTORS, RESULTS, PLAYOFF_TEAMS, LEAGUE_SHARE, VERDICT_CAPTION, champions, foolsGold, fromSlug, isEra, isFoolsGold,
  ord, otCardPath, otPath, pct, pickRate, seasonLabel, seriesIn, slugOf, teamCaption, terciles, verdict, type EraId, type TeamSeason,
} from "@/lib/otPlayoffs";
import { ShareBar } from "@/components/ShareBar";
import { OtStrip, type StripDot } from "@/components/OtStrip";
import { SiteFooter } from "@/components/SiteFooter";
import "../ot.css";

type Props = { params: Promise<{ view?: string[] }> };

function parse(view: string[] = []): { era: EraId; team?: TeamSeason } | null {
  if (view.length === 0) return { era: "all" };
  if (view.length === 1 && isEra(view[0])) return { era: view[0] };
  if (view.length === 2 && view[0] === "team") {
    const team = fromSlug(view[1]);
    return team && team.roundsWon >= 0 ? { era: "all", team } : null;
  }
  return null;
}

export function generateStaticParams() {
  return [{ view: [] }, { view: ["so"] }, { view: ["3v3"] }, ...PLAYOFF_TEAMS.map((t) => ({ view: ["team", slugOf(t)] }))];
}

const TITLE = "Overtime wins were fool's gold. Then 3-on-3 arrived.";
const DESC = "Do NHL regulation wins predict playoff success better than overtime and shootout wins? 20 playoffs, 300 series.";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = parse((await params).view);
  if (!v) return {};
  const title = v.team ? `${seasonLabel(v.team.year)} ${v.team.name}: real or fool's gold?` : TITLE;
  const description = v.team ? teamCaption(v.team) : DESC;
  const image = otCardPath({ team: v.team }, "og", false, imageVersion());
  const canonical = otPath({ era: v.era, team: v.team });
  return {
    title, description,
    alternates: { canonical },
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", site: `@${SITE_X}`, title, description, images: [image] },
  };
}

const resClass = (r: number) => (r === 4 ? "cup" : r >= 2 ? "deep" : r === 0 ? "out" : "");

function Split({ t }: { t: TeamSeason }) {
  return (
    <div className="split">
      <i style={{ flex: t.rw, background: "var(--up)" }} />
      <i style={{ flex: t.otw, background: "var(--down)" }} />
      <i style={{ flex: t.sow, background: "color-mix(in srgb,var(--down) 50%,transparent)" }} />
    </div>
  );
}

export default async function Page({ params }: Props) {
  const v = parse((await params).view);
  if (!v) notFound();
  const { era, team } = v;
  const fx = EFFECTS[era];
  const vd = verdict(era);
  const S = seriesIn(era);
  const fg = foolsGold(era);
  const tc = terciles(era);
  const champs = champions(era);
  const lo = 40, hi = 70, P = (x: number) => ((x - lo) / (hi - lo)) * 100;
  const dots: StripDot[] = PLAYOFF_TEAMS.filter((t) => ERAS[era].test(t.year)).map((t) => ({
    href: otPath({ team: t }), share: t.share, rounds: t.roundsWon, fg: isFoolsGold(t), hl: team === t,
    tip: [`${t.year} ${t.name}`, `${t.pts} pts · ${t.rw} RW · ${t.xw} OT/SO W`, `${pct(t.share)} of wins after regulation`, RESULTS[t.roundsWon]],
  }));
  const path = otPath({ era, team });

  return (
    <div className="ot">
      <div className="rink" />
      <header className="band">
        <div className="wrap">
          <div className="masthead">
            <Brand />
          </div>
          <p className="crumb"><Link href="/nhl/3-2-1-0">Alternate standings</Link> / Insights</p>
          <div className="top">
            <div>
              <h1>{TITLE}</h1>
              <p className="sub">Twenty NHL playoffs, {seriesIn("all").length} series, {PLAYOFF_TEAMS.length} playoff teams (2006 to 2026). Do regulation wins tell you more about a playoff team than its overtime and shootout wins?</p>
            </div>
            <nav className="seg" aria-label="Era">
              {Object.values(ERAS).map((e) => (
                <Link key={e.id} aria-pressed={!team && e.id === era} href={otPath({ era: e.id })} scroll={false}>{e.name} <span className="faint">{e.span}</span></Link>
              ))}
            </nav>
          </div>
          <p className="verdict"><b>{vd.lead}</b> {vd.text}</p>
          <ShareBar path={path} caption={team ? teamCaption(team, true) : VERDICT_CAPTION} imagePath={otCardPath({ team }, "post", false, imageVersion())} downloadPath={otCardPath({ team }, "post", true, imageVersion())} />
        </div>
      </header>

      <main className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          {team && (
            <section className="grid" style={{ marginBottom: 28 }}>
              <div className="panel">
                <h2>{seasonLabel(team.year)} {team.name}</h2>
                <p className="sub">{team.pts} points, {ord(team.ptsRank)} in the NHL. {ord(team.rwRank)} in regulation wins per game. {pct(team.share)} of its wins came after regulation (league typical: {pct(LEAGUE_SHARE)}).</p>
                <Split t={team} />
                <p className="sub">{team.rw} regulation · {team.otw} overtime · {team.sow} shootout wins</p>
                <p className={`res big ${resClass(team.roundsWon)}`}>{RESULTS[team.roundsWon]}</p>
                {isFoolsGold(team) && <p className="sub">Fool&apos;s gold suspect: top 8 in points with 30%+ of wins after regulation.</p>}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="card" src={otCardPath({ team }, "post", false, imageVersion())} alt={`${team.name} share card`} width={1080} height={1350} />
            </section>
          )}

          <div className="grid">
            <section className="panel">
              <h2>What 5 extra wins buy you in a playoff series</h2>
              <p className="sub small">Chance of winning a series against an otherwise even opponent, with 5 more of each result over an 82-game season. Bars from 50%; faint band is the 95% range.</p>
              <div className="odds">
                {([["rw", "Regulation wins", "var(--up)"], ["xw", "OT/SO wins", "var(--down)"], ["otl", "OT/SO losses (the loser point)", "var(--flat)"]] as const).map(([k, l, c]) => {
                  const [m, a, b] = fx[k];
                  return (
                    <div className="orow" key={k}>
                      <div className="head"><span>+5 {l}</span><span className="num">{m.toFixed(1)}%</span></div>
                      <div className="track">
                        <div className="ci" style={{ left: `${Math.max(0, P(a))}%`, width: `${Math.min(100, P(b)) - Math.max(0, P(a))}%`, background: c }} />
                        <div className="bar" style={{ left: `${Math.min(P(50), P(m))}%`, width: `${Math.abs(P(m) - P(50))}%`, background: c }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="axis"><span style={{ left: 0 }}>40%</span><span style={{ left: "33.3%", transform: "translateX(-50%)" }}>50% coin flip</span><span style={{ left: "66.7%", transform: "translateX(-50%)" }}>60%</span><span style={{ right: 0 }}>70%</span></div>
            </section>
            <section className="panel">
              <h2>Who picks the series winner?</h2>
              <p className="sub small">How often the team that was better in the regular season on each measure won the series.</p>
              <div className="pred">
                {PREDICTORS.map(({ k, label }) => {
                  const r = pickRate(era, k);
                  return (
                    <div className="prow" key={k} title={`${r.n} series`}>
                      <span className="nm">{label}</span>
                      <span className="tr"><i style={{ width: `${((r.rate - 0.3) / 0.4) * 100}%`, background: k === "xwp" ? "var(--down)" : k === "rwp" ? "var(--up)" : "var(--flat)" }} /><s /></span>
                      <span className="v">{(r.rate * 100).toFixed(1)}%</span>
                    </div>
                  );
                })}
              </div>
              <p className="note">{S.length} series. Bars start at 30%; the line marks a coin flip. Over {S.length} series a gap under about {S.length > 200 ? 5 : 8} points is within noise.</p>
            </section>
          </div>

          <section className="sec">
            <h2>Every playoff team, by how much it leaned on OT and shootouts</h2>
            <p className="sub">Each dot is one team-season, placed left to right by the share of its wins that came in overtime or a shootout. Rows show how far it went; the tick marks each row&apos;s median. Tap a dot for that team.</p>
            <div className="panel" style={{ marginTop: 12, padding: "12px 12px 6px" }}>
              <OtStrip dots={dots} />
              <div className="legend"><span><i style={{ background: "var(--gold)" }} />Fool&apos;s gold suspect: top-8 in points, 30%+ of wins after regulation</span><span><i style={{ background: "var(--up)" }} />Other playoff teams</span></div>
            </div>
            <div className="tiles">
              <div className="tile"><span className="num">{tc.low.avg.toFixed(2)}</span><small>rounds won on average by the third of playoff teams that leaned least on OT/SO (under {pct(tc.low.max)} of wins)</small></div>
              <div className="tile"><span className="num">{tc.high.avg.toFixed(2)}</span><small>rounds won by the third that leaned most ({pct(tc.high.min)}+). Part of that gap is just weaker teams.</small></div>
              <div className="tile"><span className="num">{pct(tc.high.r1)}</span><small>of the most OT-reliant third went out in round 1, vs {pct(tc.low.r1)} of the least</small></div>
            </div>
          </section>

          <section className="sec">
            <h2>The fool&apos;s gold file</h2>
            <p className="sub">{fg.list.length
              ? `Top-8 teams in points that got 30% or more of their wins after regulation: ${fg.list.length} in this span. ${fg.r1} went out in the first round. They won ${fg.avg.toFixed(2)} rounds on average, vs ${fg.grindersAvg.toFixed(2)} for top-8 teams that got under 18% of wins that way (${fg.grinders} teams). A small sample, and it leans on the shootout years.`
              : "No top-8 team relied on OT/SO for 30% of its wins in this span."}</p>
            <div className="cards">
              {fg.list.map((t) => (
                <Link key={slugOf(t)} href={otPath({ team: t })} className="tcard" scroll={false}>
                  <span className="yr">{seasonLabel(t.year)} · {t.pts} pts · {ord(t.ptsRank)} in points, {ord(t.rwRank)} in RW</span>
                  <b>{t.name}</b>
                  <Split t={t} />
                  <span className="yr">{t.rw} reg · {t.otw} OT · {t.sow} SO wins</span>
                  <span className={`res ${resClass(t.roundsWon)}`}>{RESULTS[t.roundsWon]}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="sec">
            <h2>Champions don&apos;t avoid overtime. They&apos;re just good.</h2>
            <p className="sub">Each Stanley Cup winner&apos;s rank in points and in regulation wins per game, and the share of its wins that came in OT or a shootout (league typical is about {pct(LEAGUE_SHARE)}).</p>
            <div className="scroll" style={{ marginTop: 12 }}>
              <table>
                <thead><tr><th>Year</th><th>Champion</th><th>Pts rank</th><th>RW rank</th><th className="hide-s">RW</th><th className="hide-s">OT/SO W</th><th>OT/SO share</th></tr></thead>
                <tbody>
                  {champs.map((t) => (
                    <tr key={t.year} className={team === t ? "hl" : undefined}>
                      <td>{t.year}</td><td className="tm"><Link href={otPath({ team: t })} scroll={false}>{t.name}</Link></td><td>{t.ptsRank}</td><td>{t.rwRank}</td>
                      <td className="hide-s">{t.rw}</td><td className="hide-s">{t.xw}</td><td>{pct(t.share)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="sec">
            <h2>How this was measured</h2>
            <div className="method">
              <p><b>Data.</b> Final regular-season standings from the NHL standings feed (regulation, OT and shootout wins, OT/SO losses) for 2005-06 to 2025-26, and every playoff series from 2006 to 2026. 2019-20 is left out: the season stopped at about 70 games and the playoffs used a 24-team bubble format. 2012-13 (48 games) and 2020-21 (56 games) are in, with everything per game.</p>
              <p><b>Eras.</b> Shootout era: 2006 to 2015 playoffs, 5-minute 4-on-4 overtime then a shootout. 3-on-3 era: 2016 to 2026, after 3-on-3 overtime arrived in 2015-16. Each era has exactly 150 series. Playoff overtime is always 5-on-5 with no shootout.</p>
              <p><b>&quot;5 extra wins&quot;.</b> A logistic regression of series outcome on the gap between the two teams in regulation wins, OT/SO wins and OT/SO losses (each per 82 games), so each result is valued with the others held fixed. The 95% ranges are wide: 150 series is not many.</p>
              <p><b>&quot;Who picks the winner&quot;.</b> Series where the teams were exactly tied on a measure are skipped. Over 300 series a 95% margin is roughly ±5.5 points, so 56% vs 57% is a tie. Regulation wins beat points by 0.6 points overall (bootstrap 95% range −4.4 to +5.7).</p>
              <p><b>What it doesn&apos;t say.</b> Teams that win lots of OT games are usually a bit worse at 5-on-5, so the fool&apos;s gold teams also had fewer regulation wins. The regression separates the two, and that is where the 3-on-3 era shows no penalty for OT wins. Goal differential beats every win-based measure.</p>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

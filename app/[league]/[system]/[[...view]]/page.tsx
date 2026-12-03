import { Brand } from "@/components/Brand";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolve, viewPath, cardPath } from "@/lib/view";
import { movers, ord, playoffSwaps, standings, type Row } from "@/lib/standings";
import { SystemPicker } from "@/components/SystemPicker";
import { ShareBar } from "@/components/ShareBar";
import { Slope } from "@/components/Slope";
import { Logo } from "@/components/Logo";
import { scopeCaption, teamCaption } from "@/lib/captions";
import type { LeagueData, Team } from "@/lib/types";

const sum = (t: Team, keys: string[]) => keys.reduce((s, k) => s + (t.o[k] ?? 0), 0);

export const revalidate = 1800;

type Props = { params: Promise<{ league: string; system: string; view?: string[] }> };

const fmtDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league, system, view } = await params;
  const r = resolve(league, system, view);
  if (!r) return {};
  const data = await r.league.load();
  const v0 = r.view;
  const title = v0.kind === "team"
    ? `${data.teams.find((t) => t.ab === v0.team)?.name ?? v0.team} under ${r.system.name}`
    : `${r.system.headline}: ${r.league.scopes.find((s) => s.id === v0.scope)?.long}`;
  const image = cardPath(r.league.id, r.system.slug, r.view, "og");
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
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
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
  const parts = system.parts ?? league.parts;
  let cap = team ? teamCaption(team, system.headline) : scopeCaption(rows, league.scopes.find((x) => x.id === scopeId)!.long, system.headline);
  cap += ` ${league.hashtag}`;

  return (
    <>
      <div className="rink" />
      <header className="band">
        <div className="wrap">
          <div className="masthead">
            <Brand />
            <div className="mh-r">
              {league.id === "nhl" && <Link className="insight desk" href="/nhl/insights/ot-wins">Do OT wins matter in the playoffs? →</Link>}
              <ShareBar path={path} caption={cap} imagePath={cardPath(league.id, system.slug, view, "post")} downloadPath={cardPath(league.id, system.slug, view, "post", true)} />
            </div>
          </div>
          <h1 className={team ? "withlogo" : undefined}>{team && <Logo team={team} h={56} />}{team ? team.name : system.headline}</h1>
          <p className="sub">
            {team ? `${system.headline}. ` : ""}{system.blurb} {data.live ? `Live ${league.season} standings, updated ${fmtDate(data.asOf)}.` : `${league.season} standings through ${fmtDate(data.asOf)}.`}
          </p>
          <SystemPicker presets={league.presets.map(({ slug, name }) => ({ slug, name }))} current={system.slug} weights={system.w} fields={league.custom} base={base} />
        </div>
      </header>

      <main className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <nav className="tabs" aria-label="View">
            {league.scopes.map((sc) => (
              <Link key={sc.id} aria-current={view.kind === "scope" && view.scope === sc.id ? "page" : undefined} href={viewPath(league.id, system.slug, { kind: "scope", scope: sc.id })} scroll={false}>{sc.name}</Link>
            ))}
            {league.id === "nhl" && <Link className="tab-insight" href="/nhl/insights/ot-wins">OT wins →</Link>}
          </nav>
          {team ? (
            <section className="grid">
              <div className="panel teamhero">
                <div className="pts">
                  <div><span>{league.perGame ? "Record" : "Actual"}</span><b className="mute">{team.actualText}</b></div>
                  <div className="arrow">→</div>
                  <div><span>{league.perGame ? `${system.name} pts/game` : system.name}</span><b>{team.altText}</b></div>
                </div>
                <p className="ranks">
                  {`${ord(team.rankActual)} → ${ord(team.rankAlt)} in the ${league.name}. `}
                  {team.inAlt && !team.inActual ? <strong className="up">Into the playoffs.</strong> : !team.inAlt && team.inActual ? <strong className="down">Out of the playoffs.</strong> : team.inAlt ? "Still a playoff team." : "Still outside the playoffs."}
                </p>
                <table className="mini">
                  <tbody>
                    {league.id === "nhl" ? (
                      <>
                        <tr><td>Regulation wins</td><td>{team.o.rw}</td></tr>
                        <tr><td>OT wins</td><td>{team.o.otw}</td></tr>
                        <tr><td>Shootout wins</td><td>{team.o.sow}</td></tr>
                        <tr><td>OT losses</td><td>{team.o.otl}</td></tr>
                        <tr><td>Shootout losses</td><td>{team.o.sol}</td></tr>
                        <tr><td>Regulation losses</td><td>{team.o.rl}</td></tr>
                      </>
                    ) : parts.map((p) => <tr key={p.abbr}><td>{p.label}</td><td>{sum(team, p.keys)}</td></tr>)}
                  </tbody>
                </table>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="card" src={cardPath(league.id, system.slug, view, "post")} alt={`${team.name} share card`} width={1080} height={1350} />
            </section>
          ) : (
            <div className="grid">
              <section className="panel"><Slope rows={rows} altName={system.name} teamHref={teamHref} actualUnit={league.perGame ? "record" : "pts"} altUnit={league.perGame ? "pts/game" : "pts"} /></section>
              <aside>
                <h2>Biggest movers</h2>
                {m.length ? m.map((t) => (
                  <Link key={t.ab} href={teamHref(t.ab)} className="mv">
                    <Logo team={t} h={32} />
                    <div><b>{t.name}</b><small>{[`${ord(t.rankActual)} → ${ord(t.rankAlt)}`, league.perGame ? `${t.actualText} · ${t.altText} pts/game` : `${t.actual} → ${t.alt} pts`, league.moverNote?.(t)].filter(Boolean).join(" · ")}</small></div>
                    <span className={`d ${t.delta > 0 ? "up" : "down"}`}>{t.delta > 0 ? "▲" : "▼"}{Math.abs(t.delta)}</span>
                  </Link>
                )) : <p className="sub">No team changes places in this view.</p>}
                <h2 style={{ marginTop: 24 }}>Playoff picture</h2>
                {["E", "W"].map((c) => {
                  const inn = swaps.in.filter((t) => t.conf === c), out = swaps.out.filter((t) => t.conf === c);
                  return (
                    <p key={c} className="po"><b>{c === "E" ? "East" : "West"}:</b>{" "}
                      {inn.length + out.length ? <>{inn.map((t) => <Link key={t.ab} href={teamHref(t.ab)} className="tag in">▲ {t.ab} in</Link>)}{out.map((t) => <Link key={t.ab} href={teamHref(t.ab)} className="tag out">▼ {t.ab} out</Link>)}</> : `Same ${swaps.size[c]} teams ${league.perGame ? "hold top-6 seeds" : "make it"}.`}
                    </p>
                  );
                })}
              </aside>
            </div>
          )}

          <section style={{ marginTop: 36 }}>
            <h2>{team ? `${league.name} standings` : `${league.scopes.find((x) => x.id === scopeId)!.long} standings`}</h2>
            <div className="scroll">
              <table>
                <thead><tr><th>#</th><th>Team</th><th className="hide-s">GP</th>{parts.map((p) => <th key={p.abbr} className={p.hideS ? "hide-s" : undefined} title={p.label}>{p.abbr}</th>)}<th>{league.perGame ? `${system.name} (pts/game)` : system.name}</th><th>{league.perGame ? "Record" : "Actual"}</th><th>Rank Δ</th></tr></thead>
                <tbody>
                  {(team ? standings(data, system.w, "league") : rows).map((t) => (
                    <tr key={t.ab} className={team?.ab === t.ab ? "hl" : undefined}>
                      <td className={t.inAlt ? "inpo" : undefined} title={t.inAlt ? "Playoff spot" : undefined}>{t.rankAlt}</td>
                      <td className="tm"><Link href={teamHref(t.ab)}><Logo team={t} h={22} />{t.name}</Link></td>
                      <td className="hide-s">{t.gp}</td>{parts.map((p) => <td key={p.abbr} className={p.hideS ? "hide-s" : undefined}>{sum(t, p.keys)}</td>)}
                      <td className="big">{t.altText}</td><td>{t.actualText}</td>
                      <td className={`d ${t.delta > 0 ? "up" : t.delta < 0 ? "down" : "flat"}`}>{t.delta ? `${t.delta > 0 ? "▲" : "▼"}${Math.abs(t.delta)}` : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note">
              Data: {league.notes.source(data.live)}. {league.notes.tiebreak} A green bar beside the rank marks a playoff spot under {system.name} using {league.notes.playoffs}.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}

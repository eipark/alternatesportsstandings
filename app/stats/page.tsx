import type { Metadata } from "next";
import { combine, shareTotal, top, type EventName } from "@/lib/analytics/events";
import { statsAllowed } from "@/lib/analytics/auth";
import { statsFor } from "@/lib/analytics/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Stats", robots: { index: false, follow: false } };

const LABEL: Record<EventName, string> = { pageview: "Page views", share: "Share button", download_image: "Download image", copy_image: "Copy image", copy_link: "Copy link", post_x: "Post on X" };
const RANGES = [1, 7, 30, 90];

function List({ title, rows, empty = "None yet" }: { title: string; rows: [string, number][]; empty?: string }) {
  return (
    <div className="panel">
      <h2 style={{ fontSize: 20 }}>{title}</h2>
      {rows.length === 0 ? <p className="sub">{empty}</p> : (
        <table className="mini" style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
          <tbody>{rows.map(([k, n]) => (
            <tr key={k} style={{ borderTop: "1px solid var(--line)" }}>
              <td style={{ textAlign: "left", whiteSpace: "normal", wordBreak: "break-all" }}>{k}</td>
              <td style={{ textAlign: "right", paddingLeft: 12, fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>{n.toLocaleString()}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </div>
  );
}

export default async function Stats({ searchParams }: { searchParams: Promise<{ key?: string; days?: string }> }) {
  const sp = await searchParams;
  if (!statsAllowed(sp.key)) {
    return <main className="band"><div className="wrap"><h1>Stats</h1><p className="sub">This page needs its private link.</p></div></main>;
  }
  const days = RANGES.includes(Number(sp.days)) ? Number(sp.days) : 7;
  const daily = await statsFor(days);
  const t = combine(daily);
  const shares = shareTotal(t.shares);
  const tiles: [string, number][] = [["Page views", t.pageviews], ["Visitors (daily uniques, summed)", t.visitors], ["Share actions", shares]];
  const maxPv = Math.max(1, ...daily.map((d) => d.pageviews));

  return (
    <main className="band">
      <div className="wrap" style={{ display: "grid", gap: 20 }}>
        <div className="top">
          <div><h1>Stats</h1><p className="sub">Site traffic and sharing, US Eastern days.</p></div>
          <div className="ctl">{RANGES.map((n) => (
            <a key={n} className="chip" aria-pressed={n === days} href={`/stats?key=${encodeURIComponent(sp.key!)}&days=${n}`}>{n === 1 ? "Today" : `${n} days`}</a>
          ))}</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
          {tiles.map(([k, n]) => (
            <div key={k} className="panel"><div className="sub" style={{ fontSize: 14 }}>{k}</div><div style={{ font: "800 40px var(--f-display),sans-serif" }}>{n.toLocaleString()}</div></div>
          ))}
        </div>
        {days > 1 && (
          <div className="panel">
            <h2 style={{ fontSize: 20 }}>Page views by day</h2>
            <div style={{ display: "grid", gap: 4 }}>{daily.map((d) => (
              <div key={d.day} style={{ display: "grid", gridTemplateColumns: "92px minmax(0,1fr) 56px", gap: 8, alignItems: "center", fontSize: 14 }}>
                <span className="sub">{d.day.slice(5)}</span>
                <span style={{ height: 12, borderRadius: 4, background: "var(--up)", width: `${(d.pageviews / maxPv) * 100}%`, minWidth: d.pageviews ? 2 : 0 }} />
                <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{d.pageviews} · {shareTotal(d.shares)}↗</span>
              </div>
            ))}</div>
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,340px),1fr))", gap: 12, alignItems: "start" }}>
          <List title="Share actions" rows={(Object.keys(LABEL) as EventName[]).filter((e) => e !== "pageview").map((e) => [LABEL[e], t.shares[e] ?? 0] as [string, number])} />
          <List title="Top pages" rows={top(t.paths)} />
          <List title="Most shared pages" rows={top(t.sharedPaths)} />
          <List title="Referrers" rows={top(t.referrers)} empty="No referrers yet (direct visits only)" />
          <List title="Campaigns (utm_source)" rows={top(t.utm)} />
          <List title="Countries" rows={top(t.countries)} />
          <List title="Devices" rows={top(t.devices)} />
        </div>
      </div>
    </main>
  );
}

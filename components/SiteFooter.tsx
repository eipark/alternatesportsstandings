import Link from "next/link";
import { PRESETS } from "@/lib/systems";
import { systemCopy } from "@/lib/seo";

/** Links to every indexable standings page type, plus the not-affiliated note. */
export function SiteFooter() {
  return (
    <footer className="band foot">
      <div className="wrap">
        <nav aria-label="Point systems" className="foot-links">
          <Link href="/nhl">NHL alternate standings</Link>
          {PRESETS.map((p) => <Link key={p.slug} href={`/nhl/${p.slug}`}>NHL standings {systemCopy(p).short}</Link>)}
          <Link href="/nhl/3-2-1-0/last-night">Who moved last night under 3-2-1-0</Link>
          <Link href="/nhl/insights/ot-wins">Do OT wins matter in the playoffs?</Link>
        </nav>
        <p className="note">Alternate Sports Standings is an independent fan site. It is not affiliated with or endorsed by the NHL or its teams. Team names and logos belong to their owners.</p>
      </div>
    </footer>
  );
}

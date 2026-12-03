import Link from "next/link";
export default function NotFound() {
  return (
    <main className="band"><div className="wrap">
      <h1>Not found</h1>
      <p className="sub">That league, point system or team doesn&apos;t exist. Point systems look like <code>3-2-1-0</code>.</p>
      <p><Link className="btn" href="/nhl/3-2-1-0">See the NHL under 3-2-1-0</Link></p>
    </div></main>
  );
}

import type { Team } from "@/lib/types";

/** Team logo (the dark-background version, since the site is always dark); falls back to the colour bar. */
export function Logo({ team, h, className }: { team: Pick<Team, "logo" | "color" | "name">; h: number; className?: string }) {
  if (!team.logo) return <i className={`bar ${className ?? ""}`} style={{ background: team.color, height: h }} />;
  return (
    <span className={`logo ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={team.logo.dark} alt={`${team.name} logo`} width={Math.round(h * 1.5)} height={h} loading="lazy" />
    </span>
  );
}

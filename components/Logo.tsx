import type { Team } from "@/lib/types";

/** Team logo that swaps to the dark-background version in dark mode; falls back to the colour bar. */
export function Logo({ team, h, className }: { team: Pick<Team, "logo" | "color" | "name">; h: number; className?: string }) {
  if (!team.logo) return <i className={`bar ${className ?? ""}`} style={{ background: team.color, height: h }} />;
  return (
    <picture className={`logo ${className ?? ""}`}>
      <source srcSet={team.logo.dark} media="(prefers-color-scheme: dark)" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={team.logo.light} alt={`${team.name} logo`} width={Math.round(h * 1.5)} height={h} loading="lazy" />
    </picture>
  );
}

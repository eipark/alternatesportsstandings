/* Scoreboard brand: "Alternate Sports Standings" in dot-matrix caps on black, with the three
   initials lit up in amber. It never spells the acronym out; the lit letters do. */
export const BRAND = {
  long: "Alternate Sports Standings",
  bg: "#08080a", panel: "#131317", line: "#26262c",
  ink: "#f7f1e1", mute: "#8a857a",
  hi: "#ffb000", up: "#7cff6b", down: "#ff6b3d",
} as const;

/** Each word split into its lit initial and the rest. */
export const WORDS = (["Alternate", "Sports", "Standings"] as const).map((w) => ({ initial: w[0], rest: w.slice(1) }));

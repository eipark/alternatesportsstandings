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

/** Host printed on share images, e.g. "alternatesportsstandings.com". */
export const SITE_HOST = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://alternatesportsstandings.com").host.replace(/^www\./, ""); }
  catch { return "alternatesportsstandings.com"; }
})();

/** Version tag for share-image URLs in link previews: the deploy, plus the data date when there is one.
 *  X and other sites cache a preview image by URL, so a new tag makes them fetch the new image. */
export const imageVersion = (asOf?: string) => [process.env.NEXT_PUBLIC_BUILD_ID || "dev", asOf?.replaceAll("-", "")].filter(Boolean).join(".");

/* The ASS mark: a winking donkey (a literal ass). Ears carry the site's up (blue) and down (red) colours.
   Drawn in a 100x100 box; `inset` shrinks the head so the ears survive a circular avatar crop. */
export const BRAND = { name: "ASS", long: "Alternate Sports Standings", navy: "#0a0f1d", ice: "#eef3fb", blue: "#3d74ff", red: "#ff3b4a", grey: "#9aa6bd" } as const;

export function donkey(inset = 1): string {
  const { navy: N, ice: I, blue: B, red: R, grey: G } = BRAND;
  return `<g transform="translate(50 52) scale(${inset}) translate(-50 -52)">`
    + `<g transform="rotate(-14 37 34)"><ellipse cx="37" cy="26" rx="9.5" ry="21" fill="${G}"/><ellipse cx="37" cy="28" rx="5" ry="15" fill="${B}"/></g>`
    + `<g transform="rotate(14 63 34)"><ellipse cx="63" cy="26" rx="9.5" ry="21" fill="${G}"/><ellipse cx="63" cy="28" rx="5" ry="15" fill="${R}"/></g>`
    + `<path d="M28 48C28 33 38 30 50 30C62 30 72 33 72 48C72 60 68 66 66 72L34 72C32 66 28 60 28 48Z" fill="${G}"/>`
    + `<path d="M44 31L47 23L50 30L53 22L56 31Z" fill="${N}" opacity=".55"/>`
    + `<ellipse cx="50" cy="75" rx="19" ry="14" fill="${I}"/>`
    + `<path d="M35.5 52.5Q40 48.5 44.5 52.5" stroke="${N}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
    + `<circle cx="60" cy="52" r="3.6" fill="${N}"/><circle cx="61.2" cy="50.8" r="1.1" fill="${I}"/>`
    + `<path d="M55 45.5L64.5 44" stroke="${N}" stroke-width="2" stroke-linecap="round"/>`
    + `<ellipse cx="43.5" cy="74" rx="2.6" ry="3.4" fill="${N}"/><ellipse cx="56.5" cy="74" rx="2.6" ry="3.4" fill="${N}"/>`
    + `<path d="M42 82.5Q51 86.5 59 80.5" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
}

/** Full SVG document. shape: "circle" (avatar/badge), "square" (favicon tile), "none" (transparent). */
export function markSvg({ shape = "circle", inset, size }: { shape?: "circle" | "square" | "none"; inset?: number; size?: number } = {}): string {
  const bg = shape === "circle" ? `<circle cx="50" cy="50" r="50" fill="${BRAND.navy}"/>` : shape === "square" ? `<rect width="100" height="100" rx="18" fill="${BRAND.navy}"/>` : "";
  const dims = size ? ` width="${size}" height="${size}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${dims}>${bg}${donkey(inset ?? (shape === "circle" ? 0.84 : 1))}</svg>`;
}

export const markDataUrl = (opts?: Parameters<typeof markSvg>[0]) => `data:image/svg+xml;base64,${Buffer.from(markSvg(opts)).toString("base64")}`;

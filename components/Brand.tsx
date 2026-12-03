import Link from "next/link";
import { BRAND, markSvg } from "@/lib/brand";

/** Site lockup: the winking-ass badge plus the ASS wordmark. Links home. */
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label={`${BRAND.name}, ${BRAND.long}: home`}>
      <span className="brand-mark" dangerouslySetInnerHTML={{ __html: markSvg({ shape: "circle", size: 40 }) }} />
      <span className="brand-word"><b>{BRAND.name}</b><small>{BRAND.long}</small></span>
    </Link>
  );
}

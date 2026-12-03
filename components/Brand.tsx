import Link from "next/link";
import { BRAND, WORDS } from "@/lib/brand";

/** Site wordmark: ALTERNATE SPORTS STANDINGS in dot-matrix caps, initials lit amber. Links home. */
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label={`${BRAND.long}: home`}>
      {WORDS.map((w) => (
        <span key={w.initial + w.rest}><b>{w.initial}</b>{w.rest}</span>
      ))}
    </Link>
  );
}

"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/analytics/track";

/** Records a page view on first load and on every client-side navigation (sent once the visitor interacts). */
export function Analytics() {
  const path = usePathname();
  useEffect(() => { track("pageview"); }, [path]);
  return null;
}

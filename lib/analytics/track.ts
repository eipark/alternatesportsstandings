"use client";
import type { Beacon, EventName } from "./events";

const KEY = "as_vid";
function visitor(): string {
  try {
    let v = localStorage.getItem(KEY);
    if (!v) { v = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2); localStorage.setItem(KEY, v); }
    return v;
  } catch { return "anon"; }
}

/** Fire-and-forget event to our own collector. Never throws. */
export function track(e: EventName, extra: { m?: string; p?: string } = {}) {
  try {
    if (navigator.webdriver || location.hostname === "localhost") return;
    const b: Beacon = { e, p: extra.p ?? location.pathname, v: visitor(), m: extra.m };
    if (e === "pageview") {
      const ref = document.referrer ? new URL(document.referrer).hostname : "";
      if (ref && ref !== location.hostname) b.r = ref;
      const u = new URLSearchParams(location.search).get("utm_source");
      if (u) b.u = u;
    }
    const body = JSON.stringify(b);
    if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
      fetch("/api/t", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    }
  } catch {}
}

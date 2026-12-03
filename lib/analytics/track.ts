"use client";
import type { Beacon, EventName } from "./events";

const KEY = "as_vid";
const OPT_OUT = "as_optout";

function visitor(): string {
  try {
    let v = localStorage.getItem(KEY);
    if (!v) { v = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2); localStorage.setItem(KEY, v); }
    return v;
  } catch { return "anon"; }
}

/** This browser opted out: visiting /stats or any page with ?notrack=1 sets it (?notrack=0 clears it). */
function optedOut(): boolean {
  try {
    const q = new URLSearchParams(location.search).get("notrack");
    if (q === "1" || location.pathname.startsWith("/stats")) localStorage.setItem(OPT_OUT, "1");
    if (q === "0") localStorage.removeItem(OPT_OUT);
    return localStorage.getItem(OPT_OUT) === "1";
  } catch { return false; }
}

function blocked(): boolean {
  return navigator.webdriver || location.hostname === "localhost" || /headless|lighthouse|bot|crawl|spider/i.test(navigator.userAgent) || optedOut();
}

function send(b: Beacon) {
  const body = JSON.stringify(b);
  if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
    fetch("/api/t", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  }
}

// Crawlers and link-preview renderers run JavaScript but never scroll, tap, type or move a mouse.
// So a page view is held until the visitor's first interaction, and only then sent.
let human = false;
let pending: Beacon | null = null;
const INTERACTIONS = ["pointerdown", "pointermove", "touchstart", "scroll", "keydown", "wheel"] as const;

function onHuman() {
  if (human) return;
  human = true;
  for (const ev of INTERACTIONS) window.removeEventListener(ev, onHuman, true);
  if (pending) { send(pending); pending = null; }
}

/** Fire-and-forget event to our own collector. Never throws. */
export function track(e: EventName, extra: { m?: string; p?: string } = {}) {
  try {
    if (blocked()) return;
    const b: Beacon = { e, p: extra.p ?? location.pathname, v: visitor(), m: extra.m };
    if (e === "pageview") {
      const ref = document.referrer ? new URL(document.referrer).hostname : "";
      if (ref && ref !== location.hostname) b.r = ref;
      const u = new URLSearchParams(location.search).get("utm_source");
      if (u) b.u = u;
      if (!human) {
        pending = b;
        for (const ev of INTERACTIONS) window.addEventListener(ev, onHuman, { capture: true, passive: true });
        return;
      }
      send(b);
      return;
    }
    onHuman(); // a share click is an interaction: flush the held page view first
    send(b);
  } catch {}
}

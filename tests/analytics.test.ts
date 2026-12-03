import { describe, expect, it } from "vitest";
import { combine, isBot, lastDays, summarizeDay, toStored, type StoredEvent } from "@/lib/analytics/events";
import { statsAllowed } from "@/lib/analytics/auth";

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1";
const DESK = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Chrome/131.0 Safari/537.36";

describe("toStored", () => {
  it("keeps a valid page view and fills in device and country", () => {
    const ev = toStored({ e: "pageview", p: "/nhl/3-2-1-0", v: "abc", r: "www.reddit.com", u: "X" }, { ua: UA, country: "ca", now: new Date("2026-12-03T12:00:00Z") });
    expect(ev).toEqual({ t: "2026-12-03T12:00:00.000Z", e: "pageview", p: "/nhl/3-2-1-0", v: "abc", r: "reddit.com", u: "x", c: "CA", d: "mobile", a: UA });
  });
  it("drops bots, unknown events and bad paths", () => {
    expect(toStored({ e: "pageview", p: "/", v: "a" }, { ua: "Twitterbot/1.0" })).toBeNull();
    expect(toStored({ e: "pageview", p: "/", v: "a" }, { ua: null })).toBeNull();
    expect(toStored({ e: "hack", p: "/", v: "a" }, { ua: DESK })).toBeNull();
    expect(toStored({ e: "pageview", p: "https://evil", v: "a" }, { ua: DESK })).toBeNull();
    expect(toStored({ e: "pageview", p: "/", v: "" }, { ua: DESK })).toBeNull();
  });
  it("clips long strings", () => {
    expect(toStored({ e: "share", p: "/" + "x".repeat(500), v: "a", m: "y".repeat(99) }, { ua: DESK })!.p.length).toBe(200);
  });
});

describe("summaries", () => {
  const ev = (e: StoredEvent["e"], v: string, p = "/", extra: Partial<StoredEvent> = {}): StoredEvent => ({ t: "", e, p, v, d: "desktop", ...extra });
  const day = summarizeDay("2026-12-03", [
    ev("pageview", "a", "/", { r: "x.com", c: "US" }),
    ev("pageview", "a", "/nhl/3-2-1-0"),
    ev("pageview", "b", "/", { c: "CA", d: "mobile" }),
    ev("post_x", "a", "/nhl/3-2-1-0"),
    ev("download_image", "b", "/nhl/3-2-1-0"),
  ]);
  it("counts views, visitors, shares and breakdowns", () => {
    expect(day.pageviews).toBe(3);
    expect(day.visitors).toBe(2);
    expect(day.shares).toEqual({ post_x: 1, download_image: 1 });
    expect(day.paths).toEqual({ "/": 2, "/nhl/3-2-1-0": 1 });
    expect(day.sharedPaths).toEqual({ "/nhl/3-2-1-0": 2 });
    expect(day.referrers).toEqual({ "x.com": 1 });
    expect(day.countries).toEqual({ US: 1, CA: 1 });
    expect(day.devices).toEqual({ desktop: 1, mobile: 1 });
  });
  it("combines days", () => {
    const t = combine([day, day]);
    expect(t.pageviews).toBe(6);
    expect(t.shares.post_x).toBe(2);
    expect(t.paths["/"]).toBe(4);
  });
  it("lists the last n Eastern days ending today", () => {
    expect(lastDays(3, new Date("2026-12-03T03:00:00Z"))).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
  });
});

describe("statsAllowed", () => {
  it("needs a configured, matching key", () => {
    delete process.env.STATS_KEY;
    expect(statsAllowed("anything")).toBe(false);
    process.env.STATS_KEY = "s3cret";
    expect(statsAllowed("s3cret")).toBe(true);
    expect(statsAllowed("nope")).toBe(false);
    expect(statsAllowed(null)).toBe(false);
  });
});

describe("isBot", () => {
  it("passes current browsers", () => {
    expect(isBot(UA)).toBe(false);
    expect(isBot(DESK)).toBe(false);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0")).toBe(false);
  });
  it("catches crawlers, previews, scripts and stale Chrome", () => {
    for (const ua of [
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; BingPreview/1.0b) Chrome/116.0 Safari/537.36",
      "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0;)",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/131.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/79.0.3945.88 Safari/537.36",
      "python-requests/2.32",
      "okhttp/4.12",
      "",
    ]) expect(isBot(ua), ua).toBe(true);
  });
});

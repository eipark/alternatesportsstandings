// Shared by the browser tracker, the /api/t collector and the stats aggregator.
export const EVENTS = ["pageview", "share", "download_image", "copy_image", "copy_link", "post_x"] as const;
export type EventName = (typeof EVENTS)[number];
export const SHARE_EVENTS: EventName[] = ["share", "download_image", "copy_image", "copy_link", "post_x"];

/** What the browser sends. */
export type Beacon = { e: string; p?: string; v?: string; r?: string; u?: string; m?: string };
/** What we store: one record per event. */
export type StoredEvent = {
  t: string; // ISO time
  e: EventName;
  p: string; // path
  v: string; // anonymous visitor id (random, per browser)
  r?: string; // referrer host
  u?: string; // utm_source
  m?: string; // share method detail (native, link, fallback…)
  c?: string; // country code
  d: "mobile" | "desktop";
  a?: string; // user agent, kept so bots that slip through can be found and filtered later
};

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|headless|lighthouse|pagespeed|inspectiontool|googleother|mediapartners|prerender|phantom|selenium|puppeteer|playwright|scan|monitor|uptime|pingdom|gtmetrix|curl|wget|python|node-fetch|axios|okhttp|go-http|java\//i;
/** Bots by user agent. Chrome older than 100 (2022) is almost always a scraper with a stale, hard-coded UA. */
export function isBot(ua: string | null): boolean {
  if (!ua || BOT.test(ua) || !/^Mozilla\//.test(ua)) return true;
  const chrome = ua.match(/Chrome\/(\d+)\./);
  return !!chrome && Number(chrome[1]) < 100;
}

const clip = (s: unknown, n: number) => (typeof s === "string" && s ? s.slice(0, n) : undefined);

/** Validates a beacon and turns it into a stored record, or null if it should be dropped. */
export function toStored(b: Beacon, ctx: { ua: string | null; country?: string; now?: Date }): StoredEvent | null {
  if (!b || !EVENTS.includes(b.e as EventName) || isBot(ctx.ua)) return null;
  const p = clip(b.p, 200);
  const v = clip(b.v, 40);
  if (!p || !p.startsWith("/") || !v) return null;
  const rec: StoredEvent = {
    t: (ctx.now ?? new Date()).toISOString(),
    e: b.e as EventName,
    p,
    v,
    d: /mobi|android|iphone|ipad/i.test(ctx.ua ?? "") ? "mobile" : "desktop",
  };
  const r = clip(b.r, 100);
  if (r) rec.r = r.replace(/^www\./, "");
  const u = clip(b.u, 60);
  if (u) rec.u = u.toLowerCase();
  const m = clip(b.m, 30);
  if (m) rec.m = m;
  const a = clip(ctx.ua, 200);
  if (a) rec.a = a;
  const c = clip(ctx.country, 2);
  if (c) rec.c = c.toUpperCase();
  return rec;
}

export type DayStats = {
  day: string;
  pageviews: number;
  visitors: number;
  shares: Partial<Record<EventName, number>>;
  paths: Record<string, number>;
  sharedPaths: Record<string, number>;
  referrers: Record<string, number>;
  utm: Record<string, number>;
  countries: Record<string, number>;
  devices: Record<string, number>;
};

const bump = (o: Record<string, number>, k: string | undefined) => { if (k) o[k] = (o[k] ?? 0) + 1; };

export function summarizeDay(day: string, events: StoredEvent[]): DayStats {
  const s: DayStats = { day, pageviews: 0, visitors: 0, shares: {}, paths: {}, sharedPaths: {}, referrers: {}, utm: {}, countries: {}, devices: {} };
  const visitors = new Set<string>();
  const seen = new Set<string>(); // one country/device count per visitor
  for (const ev of events) {
    visitors.add(ev.v);
    if (ev.e === "pageview") {
      s.pageviews++;
      bump(s.paths, ev.p);
      bump(s.referrers, ev.r);
      bump(s.utm, ev.u);
    } else {
      s.shares[ev.e] = (s.shares[ev.e] ?? 0) + 1;
      bump(s.sharedPaths, ev.p);
    }
    if (!seen.has(ev.v)) {
      seen.add(ev.v);
      bump(s.countries, ev.c);
      bump(s.devices, ev.d);
    }
  }
  s.visitors = visitors.size;
  return s;
}

export type Totals = Omit<DayStats, "day"> & { days: string[] };

/** Adds up days. Visitors are summed per day (daily uniques), not deduplicated across days. */
export function combine(days: DayStats[]): Totals {
  const t: Totals = { days: days.map((d) => d.day), pageviews: 0, visitors: 0, shares: {}, paths: {}, sharedPaths: {}, referrers: {}, utm: {}, countries: {}, devices: {} };
  const add = (into: Record<string, number>, from: Record<string, number>) => { for (const [k, n] of Object.entries(from)) into[k] = (into[k] ?? 0) + n; };
  for (const d of days) {
    t.pageviews += d.pageviews;
    t.visitors += d.visitors;
    add(t.shares as Record<string, number>, d.shares as Record<string, number>);
    for (const k of ["paths", "sharedPaths", "referrers", "utm", "countries", "devices"] as const) add(t[k], d[k]);
  }
  return t;
}

export const top = (o: Record<string, number>, n = 10) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
export const shareTotal = (s: Partial<Record<EventName, number>>) => Object.values(s).reduce((a, b) => a + (b ?? 0), 0);

/** YYYY-MM-DD in US Eastern, so a "day" matches the NHL schedule's day. */
export function dayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
export function lastDays(n: number, now = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(now.getTime() - i * 86_400_000)));
  return [...new Set(out)];
}

import { NextResponse } from "next/server";
import { toStored, type Beacon } from "@/lib/analytics/events";
import { saveEvent } from "@/lib/analytics/store";

export const dynamic = "force-dynamic";

// Netlify passes the visitor's location as base64 JSON in x-nf-geo.
function country(req: Request): string | undefined {
  const raw = req.headers.get("x-nf-geo");
  if (raw) {
    try { return JSON.parse(Buffer.from(raw, "base64").toString("utf8"))?.country?.code; } catch {}
  }
  return req.headers.get("x-country") ?? undefined;
}

export async function POST(req: Request) {
  let body: Beacon;
  try { body = JSON.parse(await req.text()); } catch { return new NextResponse(null, { status: 400 }); }
  const ev = toStored(body, { ua: req.headers.get("user-agent"), country: country(req) });
  if (ev) {
    try { await saveEvent(ev); } catch (e) { console.error("analytics: save failed", e); }
  }
  return new NextResponse(null, { status: 204 });
}

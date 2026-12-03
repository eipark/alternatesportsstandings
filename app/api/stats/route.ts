import { NextResponse } from "next/server";
import { combine } from "@/lib/analytics/events";
import { statsAllowed } from "@/lib/analytics/auth";
import { statsFor } from "@/lib/analytics/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const key = url.searchParams.get("key") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!statsAllowed(key)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const days = Math.min(Math.max(Number(url.searchParams.get("days")) || 7, 1), 90);
  const daily = await statsFor(days);
  return NextResponse.json({ totals: combine(daily), daily }, { headers: { "cache-control": "no-store" } });
}

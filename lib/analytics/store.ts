import { getStore } from "@netlify/blobs";
import { dayKey, lastDays, summarizeDay, type DayStats, type StoredEvent } from "./events";

// One blob per event under e/<day>/, and a cached summary under d/<day> once that day is over.
const store = () => getStore({ name: "analytics", consistency: "strong" });

export async function saveEvent(ev: StoredEvent) {
  const day = dayKey(new Date(ev.t));
  const key = `e/${day}/${ev.t.replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 10)}`;
  await store().setJSON(key, ev);
}

async function loadDay(day: string): Promise<DayStats> {
  const s = store();
  const { blobs } = await s.list({ prefix: `e/${day}/` });
  const events: StoredEvent[] = [];
  for (let i = 0; i < blobs.length; i += 50) {
    const batch = await Promise.all(blobs.slice(i, i + 50).map((b) => s.get(b.key, { type: "json" }) as Promise<StoredEvent | null>));
    for (const e of batch) if (e) events.push(e);
  }
  return summarizeDay(day, events);
}

export async function statsFor(days: number): Promise<DayStats[]> {
  const s = store();
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86_400_000));
  // List summaries first rather than reading keys that may not exist.
  const cached = new Set((await s.list({ prefix: "d/" })).blobs.map((b) => b.key));
  const out: DayStats[] = [];
  for (const day of lastDays(days)) {
    if (day !== today && cached.has(`d/${day}`)) {
      const hit = (await s.get(`d/${day}`, { type: "json" })) as DayStats | null;
      if (hit) { out.push(hit); continue; }
    }
    const sum = await loadDay(day);
    // Days before yesterday are closed, so their summary never changes. (Yesterday may still get late beacons.)
    if (day < yesterday) await s.setJSON(`d/${day}`, sum).catch((e) => console.error("analytics: cache failed", e));
    out.push(sum);
  }
  return out;
}

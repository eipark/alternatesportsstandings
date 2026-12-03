import { getStore } from "@netlify/blobs";
const s = getStore({ name: "analytics", siteID: "43c8f1e0-19fd-4aa2-880b-605b16819e8e", token: process.env.NETLIFY_PERSONAL_TOKEN });
const { blobs } = await s.list({ prefix: "e/" });
const evs = await Promise.all(blobs.map(b => s.get(b.key, { type: "json" })));
const by = {};
for (const e of evs) { (by[e.v] ??= []).push(e); }
console.log(evs.length, "events", Object.keys(by).length, "visitors");
for (const [v, es] of Object.entries(by)) console.log(v.slice(0,8), es.length, es[0].c, es[0].d, es[0].t.slice(11,19), es.at(-1).t.slice(11,19), [...new Set(es.map(e=>e.p))].slice(0,3).join(" "), es[0].r||"", es.filter(e=>e.e!=="pageview").map(e=>e.e).join(","));

# Alternate Sports Standings

What would the standings look like under a different point system? This site re-scores live NHL standings (3-2-1-0 by default), shows who climbs and falls, who moves in or out of the playoffs, and makes share images for every view.

## Run it

```sh
npm install
npm run dev      # http://localhost:3000 → redirects to /nhl/3-2-1-0
npm test         # vitest
npm run build
```

Hosted on Netlify (https://alternatesportsstandings.netlify.app), which builds and deploys every push to `main` using `netlify.toml` and the Next.js runtime plugin. `NEXT_PUBLIC_SITE_URL` is set in Netlify so link previews use absolute image URLs.

## URLs

| Path | What |
|---|---|
| `/nhl/3-2-1-0` | League view under 3-2-1-0 |
| `/nhl/3-2-1-0/atlantic` | Any scope: `east`, `west`, `atlantic`, `metropolitan`, `central`, `pacific` |
| `/nhl/3-2-1-0/team/nyr` | One team |
| `/nhl/4-2-1-0` | Any custom system: `rw-otw-otl-rl`, each 0–9 |
| `/nhl/3-2-1-0-1-1` | Six numbers add separate shootout win/loss values |
| `/api/card/nhl/3-2-1-0/league?format=og` | Share image. `format` = `og` (1200×630), `post` (1080×1350; full league is 1080×1920), `story`. Add `download=1` to download. |

Every page sets `og:image` / `twitter:image` to its own card, so links unfurl with a picture on X, iMessage, Slack, Discord, etc.

## How it's put together

- `lib/types.ts` — every game ends in one of six outcomes (`rw`, `otw`, `sow`, `otl`, `sol`, `rl`). A point system is just a weight per outcome.
- `lib/systems.ts` — preset systems and slug parsing. Add a preset by adding an entry.
- `lib/leagues/nhl.ts` — loads `api-web.nhle.com/v1/standings/now` (cached 30 min), falls back to `nhl-snapshot.json` if the API is down. Also defines scopes and the playoff format.
- `lib/leagues/nba.ts` + `nba-systems.ts` — NBA (prototype): every finished regular-season game from ESPN's public scoreboard (one request per day; finished days cached a week), tallied into per-team counters (reg/OT wins and losses, wins by 15+, losses by 5 or fewer, quarters won). Ranked by points per game, since the real table is win %. Presets: `/nba/3-2-1-0`, `/nba/rugby`, `/nba/quarters`, `/nba/3-1-1-0`. Falls back to `nba-snapshot.json`.
- `lib/leagues/index.ts` — league registry. A new league is a new `LeagueDef` here.
- `lib/standings.ts` — ranking (tiebreaks: points, fewer GP, RW, goal diff), deltas, movers, playoff swaps.
- `lib/cards.tsx` + `app/api/card/...` — share images rendered with `next/og` using the bundled Barlow fonts in `assets/fonts`.
- `app/[league]/[system]/[[...view]]/page.tsx` — the page.

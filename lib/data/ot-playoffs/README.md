# NHL OT/SO wins vs playoff success (2006-2026)

- `nhl.json`: what the app imports. `teams` rows follow `fields` (season end year, team, GP, regulation wins, OT wins, shootout wins, OT/SO losses, regulation losses, GF, GA, points% rank, RW-per-game rank, playoff rounds won where -1 = missed). `series` rows are `[year, round, winner, loser]`, round 4 = Cup Final.
- `model-effects.json`: series-win % for +5 of each result per 82 GP vs an even opponent, `[estimate, lo95, hi95]`, from a logistic regression of series outcome on the two teams' per-82 gaps in RW, OT/SO W and OT/SO L. Fit offline; rerun if the data changes.
- CSVs: the same data in flat form.

Sources: final standings from NHL standings API snapshots mirrored at github.com/Data-Dunkers/data (2005-06 to 2024-25) and github.com/armaan3722/hockey-stats (2025-26). Series 2006-2025 checked against standings (first-round teams match clinch flags; brackets chain); 2026 from CBS Sports' bracket page. 2019-20 is excluded (season stopped at about 70 games; 24-team bubble). `tests/otPlayoffs.test.ts` guards the structure and the headline numbers.

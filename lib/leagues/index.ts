import type { LeagueDef } from "../types";
import { NHL } from "./nhl";
import { NBA } from "./nba";

/** Add new leagues here. */
export const LEAGUES: Record<string, LeagueDef> = { nhl: NHL, nba: NBA };
export const getLeague = (id: string) => LEAGUES[id.toLowerCase()];

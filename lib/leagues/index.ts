import type { LeagueDef } from "../types";
import { NHL } from "./nhl";

/** Add new leagues here. */
export const LEAGUES: Record<string, LeagueDef> = { nhl: NHL };
export const getLeague = (id: string) => LEAGUES[id.toLowerCase()];

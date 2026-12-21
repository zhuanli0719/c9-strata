import teams from "../src/data/fallback/teams.json";
import champions from "../src/data/fallback/champions.json";
import players from "../src/data/fallback/players.json";
import series_index from "../src/data/fallback/series_index.json";
import type { Data } from "../src/domain/types";
import { fresh, apply, complete } from "../src/domain/draftEngine";
export const data = {
  teams,
  champions,
  players,
  series_index,
  live: false,
} as unknown as Data;
export const start = fresh("47351", teams[0].id);
export const full = data.champions
  .slice(0, 20)
  .reduce((d, c) => apply(d, c.id), start);
export const next = complete(full, "blue");

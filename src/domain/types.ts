export const roles = ["Top", "Jungle", "Mid", "Bot", "Support"] as const;
export type Role = (typeof roles)[number];
export type Side = "blue" | "red";
export const sides: Side[] = ["blue", "red"];
export type Rule = "Hard Fearless" | "Soft Fearless" | "Standard";
type Stats = {
  games: number;
  wins: number;
  blueGames: number;
  blueWins: number;
  redGames: number;
  redWins: number;
};
export type Champion = Stats & {
  id: string;
  key: string;
  name: string;
  roles: Role[];
  damageType: "AP" | "AD" | "MIXED";
  tags: string[];
  bans: number;
  synergies: Record<string, number>;
  counters: Record<string, number>;
};
export type Player = {
  name: string;
  teamId: string;
  role: Role;
  id: string;
  games: number;
  championPool: {
    championId: string;
    games: number;
    wins: number;
    kills: number;
    deaths: number;
    assists: number;
  }[];
};
export type Team = Stats & {
  id: string;
  name: string;
  shortName: string;
  league: string;
  avgDurationSec: number;
  firstBloodPct: number;
  firstTowerPct: number;
  firstDragonPct: number;
  firstHeraldPct: number;
  firstVoidgrubPct: number;
  firstBaronPct: number;
  baronConversionPct: number;
  tempoCurve: Record<"early" | "mid" | "late", number>;
  rolePools: Record<Role, string[]>;
  topBans: string[];
  topPicks: string[];
};
export type Match = { blueTeamId: string; redTeamId: string };
export type Game = Match & {
  flagged?: boolean;
  gameNumber: number;
  winnerSide: Side;
  bluePicks: string[];
  redPicks: string[];
  blueBans: string[];
  redBans: string[];
  durationSec: number;
  firstBloodSide: Side | null;
  firstDragonSide: Side | null;
  firstTowerSide: Side | null;
  firstBaronSide: Side | null;
};
export type Series = Match & {
  incomplete?: boolean;
  seriesId: string;
  date: string;
  league: string;
  format: string;
  patch: string;
  tournament: string;
  score: string;
  games: Game[];
};
export type Manifest = {
  source: string;
  generatedAt: string;
  seriesCount: number;
  gamesCount: number;
  teamsCount: number;
  championsCount: number;
};
export type Data = {
  manifest?: Manifest;
  teams: Team[];
  players: Player[];
  champions: Champion[];
  series_index: Series[];
  live: boolean;
};
export type Draft = Match & {
  ourTeamId: string;
  format: 3 | 5;
  rule: Rule;
  history: Game[];
  moves: string[];
  note: string;
};

import {
  roles,
  sides,
  type Draft,
  type Side,
  type Player,
  type Game,
  type Series,
} from "./types";
export const sequence = ["BRBRBR", "BRRBBR", "RBRB", "RBBR"].flatMap((row, i) =>
  [...row].map((s, j) => ({
    side: (s === "B" ? "blue" : "red") as Side,
    kind: i % 2 ? ("Picks" as const) : ("Bans" as const),
    label: s + ((i < 2 ? 1 : 4) + row.slice(0, j).split(s).length - 1),
    phase: i < 2 ? 1 : 2,
  })),
);
export const other = (s: Side) => (s === "blue" ? "red" : "blue");
export const fresh = (blueTeamId: string, redTeamId: string): Draft => ({
  blueTeamId,
  redTeamId,
  ourTeamId: blueTeamId,
  format: 5,
  rule: "Hard Fearless",
  history: [],
  moves: [],
  note: "",
});
export function locks(d: Draft, s: Side) {
  return new Set(
    d.rule === "Standard"
      ? []
      : d.history.flatMap((g) =>
          sides.flatMap((k) =>
            d.rule === "Hard Fearless" || g[`${k}TeamId`] === d[`${s}TeamId`]
              ? g[`${k}Picks`]
              : [],
          ),
        ),
  );
}
export const wins = (d: Draft, s: Side) =>
  d.history.filter((g) => g[`${g.winnerSide}TeamId`] === d[`${s}TeamId`])
    .length;
export const over = (d: Draft) =>
  d.history.length >= d.format || sides.some((s) => wins(d, s) > d.format / 2);
export function apply(d: Draft, c: string) {
  const step = sequence[d.moves.length];
  if (
    !step ||
    over(d) ||
    !c ||
    d.moves.includes(c) ||
    locks(d, step.side).has(c)
  )
    return d;
  return { ...d, moves: [...d.moves, c] };
}
export const undo = (d: Draft, n = Math.max(0, d.moves.length - 1)) => ({
  ...d,
  moves: d.moves.slice(0, n),
});
export const selected = (d: Draft, s: Side, k: "Picks" | "Bans") =>
  d.moves.filter((_, i) => sequence[i].side === s && sequence[i].kind === k);
export function complete(d: Draft, winnerSide: Side): Draft {
  if (d.moves.length !== 20 || over(d)) return d;
  const g: Game = {
    blueTeamId: d.blueTeamId,
    redTeamId: d.redTeamId,
    winnerSide,
    gameNumber: d.history.length + 1,
    durationSec: 0,
    bluePicks: selected(d, "blue", "Picks"),
    redPicks: selected(d, "red", "Picks"),
    blueBans: selected(d, "blue", "Bans"),
    redBans: selected(d, "red", "Bans"),
    firstBloodSide: null,
    firstBaronSide: null,
    firstTowerSide: null,
    firstDragonSide: null,
  };
  return { ...d, moves: [], history: [...d.history, g] };
}
export function branch(s: Series, i: number): Draft {
  const g = s.games[i];
  return {
    ...fresh(g.blueTeamId, g.redTeamId),
    format: s.format === "BO5" || i >= 3 ? 5 : 3,
    history: s.games.slice(0, i),
  };
}
export function pinch(d: Draft, players: Player[], s: Side = "red") {
  const blocked = new Set([...locks(d, s), ...d.moves]);
  return roles.flatMap((role) => {
    const p = players.find(
      (p) => p.teamId === d[`${s}TeamId`] && p.role === role,
    );
    if (!p) return [];
    const left = p.championPool
      .filter((c) => c.games >= 2 && !blocked.has(c.championId))
      .map((c) => c.championId);
    return [{ role, left, alert: d.history.length >= 2 && left.length <= 2 }];
  });
}

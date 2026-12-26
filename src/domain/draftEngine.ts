import {
  roles,
  sides,
  type Data,
  type Draft,
  type Role,
  type Side,
  type Player,
  type Game,
  type Series,
} from "./types";
import { pct } from "./scouting";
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
export function branch(s: Series, i: number, ourTeamId?: string): Draft {
  const g = s.games[i];
  return {
    ...fresh(g.blueTeamId, g.redTeamId),
    ourTeamId: ourTeamId ?? g.blueTeamId,
    format: s.format === "BO5" || i >= 3 ? 5 : 3,
    history: s.games.slice(0, i),
  };
}
export function showcaseSeries(data: Data): Draft | null {
  const c9 = data.teams.find((t) => t.shortName === "C9" || t.id === "47351");
  const target =
    data.series_index.find((s) => s.seriesId === "2953533") ??
    data.series_index.find(
      (s) =>
        s.games.length >= 3 &&
        (!c9 || s.blueTeamId === c9.id || s.redTeamId === c9.id),
    );
  if (!target) return null;
  const gameIdx = Math.min(4, target.games.length - 1);
  const d = branch(target, gameIdx, c9?.id);
  const lockCount = locks(d, "blue").size;
  const blueWins = wins(d, "blue");
  const redWins = wins(d, "red");
  return {
    ...d,
    note: `${target.tournament || target.league} G${gameIdx + 1} (${blueWins}–${redWins}${
      gameIdx === 4 ? " Silver Scrapes" : ""
    }) · ${lockCount} Fearless locks active.`,
  };
}
export type AttritionStatus = "Deep" | "Tight" | "Pinched";
export type AttritionRow = {
  role: Role;
  playerName: string;
  totalComfort: number;
  burnedComfort: number;
  remaining: string[];
  status: AttritionStatus;
};
export function attrition(
  d: Draft,
  data: Data,
): Record<Side, AttritionRow[]> {
  const sideRows = (s: Side): AttritionRow[] => {
    const blocked = new Set([...locks(d, s), ...d.moves]);
    return roles.map((role) => {
      const p = data.players.find(
        (pl) => pl.teamId === d[`${s}TeamId`] && pl.role === role,
      );
      const comfort = (p?.championPool ?? []).filter((c) => c.games >= 2);
      const remaining = comfort
        .filter((c) => !blocked.has(c.championId))
        .map((c) => c.championId);
      const totalComfort = comfort.length;
      const burnedComfort = totalComfort - remaining.length;
      const status: AttritionStatus =
        remaining.length <= 2
          ? "Pinched"
          : remaining.length <= 4
            ? "Tight"
            : "Deep";
      return {
        role,
        playerName: p?.name ?? "—",
        totalComfort,
        burnedComfort,
        remaining,
        status,
      };
    });
  };
  return { blue: sideRows("blue"), red: sideRows("red") };
}
export type CompProfile = {
  count: number;
  ap: number;
  ad: number;
  mixed: number;
  tags: {
    ENGAGE: boolean;
    FRONTLINE: boolean;
    SCALING: boolean;
    DISENGAGE: boolean;
    POKE: boolean;
    FLEX: boolean;
  };
  archetype: string;
  warnings: string[];
};
export function compProfile(d: Draft, data: Data, s: Side): CompProfile {
  const picks = selected(d, s, "Picks");
  const champs = picks
    .map((id) => data.champions.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const count = champs.length;
  let ap = 0,
    ad = 0,
    mixed = 0;
  const tagSet = new Set<string>();
  for (const c of champs) {
    if (c.damageType === "AP") ap++;
    else if (c.damageType === "AD") ad++;
    else mixed++;
    for (const t of c.tags) tagSet.add(t);
  }
  const tags = {
    ENGAGE: tagSet.has("ENGAGE"),
    FRONTLINE: tagSet.has("FRONTLINE"),
    SCALING: tagSet.has("SCALING"),
    DISENGAGE: tagSet.has("DISENGAGE"),
    POKE: tagSet.has("POKE"),
    FLEX: tagSet.has("FLEX"),
  };
  const archetype =
    count === 0
      ? "Open"
      : tags.ENGAGE && tags.FRONTLINE && tags.SCALING
        ? "Teamfight Scaling"
        : tags.ENGAGE && tags.FRONTLINE
          ? "Hard Engage"
          : tags.POKE && tags.DISENGAGE
            ? "Poke / Disengage"
            : tags.SCALING && tags.DISENGAGE
              ? "Protect & Scale"
              : tags.ENGAGE
                ? "Dive / Pick"
                : tags.POKE
                  ? "Siege / Poke"
                  : tags.SCALING
                    ? "Late Scaling"
                    : "Skirmish / Flex";
  const warnings: string[] = [];
  if (count >= 3) {
    if (ad >= 3 && ap === 0) warnings.push("Heavy AD");
    if (ap >= 3 && ad === 0) warnings.push("Heavy AP");
    if (!tags.ENGAGE) warnings.push("No Engage");
    if (!tags.FRONTLINE) warnings.push("No Frontline");
  }
  return { count, ap, ad, mixed, tags, archetype, warnings };
}
export function flexAlerts(d: Draft, data: Data, s: Side) {
  const claimed = new Set<Role>();
  let candidates = selected(d, s, "Picks").map((championId) => ({
    championId,
    roles: data.champions.find((c) => c.id === championId)?.roles ?? [],
  }));
  while (candidates.some((c) => c.roles.length === 1)) {
    for (const c of candidates) {
      if (c.roles.length === 1) claimed.add(c.roles[0]);
    }
    candidates = candidates.map((c) => ({
      ...c,
      roles: c.roles.filter((role) => !claimed.has(role)),
    }));
  }
  return candidates.filter((c) => c.roles.length > 1);
}
export type CompMatchup = {
  blueArchetype: string;
  redArchetype: string;
  blueScore: number;
  redScore: number;
  verdict: string;
  window: "Early (<20m)" | "Mid-Game (20–30m)" | "Late Scaling (30m+)";
};
const archetypeGroup = (a: string): "engage" | "poke" | "scale" | "flex" =>
  a === "Hard Engage" || a === "Dive / Pick"
    ? "engage"
    : a === "Poke / Disengage" || a === "Siege / Poke"
      ? "poke"
      : a === "Protect & Scale" ||
          a === "Teamfight Scaling" ||
          a === "Late Scaling"
        ? "scale"
        : "flex";
export function compMatchup(d: Draft, data: Data): CompMatchup | null {
  const blueComp = compProfile(d, data, "blue");
  const redComp = compProfile(d, data, "red");
  if (!blueComp.count || !redComp.count) return null;
  const blueTeam = data.teams.find((t) => t.id === d.blueTeamId);
  const redTeam = data.teams.find((t) => t.id === d.redTeamId);
  const bg = archetypeGroup(blueComp.archetype);
  const rg = archetypeGroup(redComp.archetype);
  let tri = 0;
  if (
    (bg === "engage" && rg === "poke") ||
    (bg === "poke" && rg === "scale") ||
    (bg === "scale" && rg === "engage")
  )
    tri = 6;
  else if (
    (rg === "engage" && bg === "poke") ||
    (rg === "poke" && bg === "scale") ||
    (rg === "scale" && bg === "engage")
  )
    tri = -6;
  const integrity = Math.max(
    -6,
    Math.min(6, (redComp.warnings.length - blueComp.warnings.length) * 3),
  );
  const symRound = (x: number) => Math.sign(x) * Math.round(Math.abs(x));
  const macro = Math.max(
    -5,
    Math.min(
      5,
      symRound(
        ((blueTeam?.avgGoldDiff15 ?? 0) - (redTeam?.avgGoldDiff15 ?? 0)) / 250,
      ),
    ),
  );
  const blueScore = Math.max(35, Math.min(65, 50 + tri + integrity + macro));
  const redScore = 100 - blueScore;
  const window: CompMatchup["window"] =
    bg === "scale" || rg === "scale"
      ? "Late Scaling (30m+)"
      : bg === "engage" && rg === "engage"
        ? "Early (<20m)"
        : "Mid-Game (20–30m)";
  const verdict =
    tri > 0
      ? `Blue's ${blueComp.archetype} counters Red's ${redComp.archetype} — press ${window.toLowerCase()} windows.`
      : tri < 0
        ? `Red's ${redComp.archetype} counters Blue's ${blueComp.archetype} — Blue must sidestep bad fights.`
        : Math.abs(integrity) >= 3
          ? `${integrity > 0 ? "Blue" : "Red"} holds cleaner comp balance (fewer draft warnings).`
          : `Even stylistic clash — execution around Baron & vision decides ${window.toLowerCase()}.`;
  return {
    blueArchetype: blueComp.archetype,
    redArchetype: redComp.archetype,
    blueScore,
    redScore,
    verdict,
    window,
  };
}
export type PlanConflictKind = "BURNED" | "ACTIVE" | "DUPLICATE";
export type PlanConflict = {
  gameNumber: number;
  championId: string;
  kind: PlanConflictKind;
  detail: string;
};
export function planConflicts(d: Draft): PlanConflict[] {
  if (!d.plan || d.rule === "Standard") return [];
  const curGame = d.history.length + 1;
  const burnedInGame = new Map<string, number>();
  for (const g of d.history) {
    const picks = [
      ...(d.rule === "Hard Fearless" || g.blueTeamId === d.ourTeamId
        ? g.bluePicks
        : []),
      ...(d.rule === "Hard Fearless" || g.redTeamId === d.ourTeamId
        ? g.redPicks
        : []),
    ];
    for (const id of picks) {
      if (!burnedInGame.has(id) || g.gameNumber < burnedInGame.get(id)!) {
        burnedInGame.set(id, g.gameNumber);
      }
    }
  }
  const plannedGames = new Map<string, number[]>();
  const entries = Object.entries(d.plan)
    .map(([k, v]) => [Number(k), v ?? []] as const)
    .filter(([g, v]) => Number.isInteger(g) && g >= 1 && g <= d.format && v.length > 0)
    .sort((a, b) => a[0] - b[0]);
  for (const [gameNumber, champs] of entries) {
    for (const id of new Set(champs)) {
      const list = plannedGames.get(id) ?? [];
      list.push(gameNumber);
      plannedGames.set(id, list);
    }
  }
  const conflicts: PlanConflict[] = [];
  for (const [gameNumber, champs] of entries) {
    for (const championId of new Set(champs)) {
      const burnedAt = burnedInGame.get(championId);
      if (burnedAt != null && burnedAt < gameNumber) {
        conflicts.push({
          gameNumber,
          championId,
          kind: "BURNED",
          detail: `Burned in G${burnedAt}`,
        });
      } else if (gameNumber > curGame && d.moves.includes(championId)) {
        conflicts.push({
          gameNumber,
          championId,
          kind: "ACTIVE",
          detail: `Used in active G${curGame}`,
        });
      }
      const games = plannedGames.get(championId) ?? [];
      if (games.length > 1) {
        conflicts.push({
          gameNumber,
          championId,
          kind: "DUPLICATE",
          detail: `Planned in ${games.map((g) => "G" + g).join(" & ")}`,
        });
      }
    }
  }
  return conflicts;
}
export function draftMomentum(
  d: Draft,
  data: Data,
): {
  step: number;
  label: string;
  move: string;
  blueScore: number;
  delta: number;
}[] {
  let prev = 50;
  return d.moves.map((move, i) => {
    const m = compMatchup({ ...d, moves: d.moves.slice(0, i + 1) }, data);
    const blueScore = m ? m.blueScore : 50;
    const delta = blueScore - prev;
    prev = blueScore;
    return {
      step: i + 1,
      label: sequence[i].label,
      move,
      blueScore,
      delta,
    };
  });
}
export type OpponentLockRead = {
  championId: string;
  verdict: "TRUE ROSTER FLEX" | "POCKET PICK" | "SINGLE-ROLE" | "META REACH";
  detail: string;
  players: { name: string; role: Role; games: number; wr: number }[];
  counters: { championId: string; wr: number }[];
};
export function opponentLockRead(
  d: Draft,
  data: Data,
): OpponentLockRead | null {
  const enemySide: Side = d.blueTeamId === d.ourTeamId ? "red" : "blue";
  const ourSide: Side = other(enemySide);
  const enemyPicks = selected(d, enemySide, "Picks");
  if (!enemyPicks.length) return null;
  const championId = enemyPicks[enemyPicks.length - 1];
  const players = data.players
    .filter((p) => p.teamId === d[`${enemySide}TeamId`])
    .flatMap((p) =>
      p.championPool
        .filter((entry) => entry.championId === championId && entry.games > 0)
        .map((entry) => ({
          name: p.name,
          role: p.role,
          games: entry.games,
          wr: pct(entry.wins, entry.games),
        })),
    )
    .sort((a, b) => b.games - a.games || b.wr - a.wr);
  const verdict: OpponentLockRead["verdict"] =
    players.length >= 2
      ? "TRUE ROSTER FLEX"
      : players.length === 1 && players[0].games >= 3
        ? "POCKET PICK"
        : players.length === 1
          ? "SINGLE-ROLE"
          : "META REACH";
  const detail =
    players.length >= 2
      ? `Played by ${players
          .slice(0, 3)
          .map((p) => `${p.name} (${p.role}, ${p.games}g)`)
          .join(" & ")}`
      : players.length === 1
        ? `${players[0].name} (${players[0].role}) · ${players[0].games}g (${players[0].wr}% WR)`
        : `0 recorded GRID games on active ${enemySide} starters`;
  const ourLocks = locks(d, ourSide);
  const counters = data.champions
    .filter(
      (c) =>
        !ourLocks.has(c.id) &&
        !d.moves.includes(c.id) &&
        (c.counters[championId] ?? 0) >= 52,
    )
    .sort(
      (a, b) =>
        (b.counters[championId] ?? 0) - (a.counters[championId] ?? 0) ||
        b.games + b.bans - (a.games + a.bans),
    )
    .slice(0, 2)
    .map((c) => ({ championId: c.id, wr: c.counters[championId] }));
  return { championId, verdict, detail, players, counters };
}
export function auditFearlessCorpus(data: Data) {
  const champSet = new Set(data.champions.map((c) => c.id));
  let multiGameSeries = 0;
  let totalGames = 0;
  let crossGameRepeats = 0;
  let priorLockChecks = 0;
  let blockedChecks = 0;
  for (const s of data.series_index) {
    if (s.games.length < 2) continue;
    multiGameSeries++;
    const seen = new Set<string>();
    for (let gi = 0; gi < s.games.length; gi++) {
      const g = s.games[gi];
      totalGames++;
      if (gi > 0) {
        const d: Draft = { ...branch(s, gi), rule: "Hard Fearless" };
        const locked = locks(d, "blue");
        for (const p of seen) {
          if (!champSet.has(p)) continue;
          priorLockChecks++;
          if (locked.has(p)) blockedChecks++;
        }
        for (const p of [...g.bluePicks, ...g.redPicks]) {
          if (seen.has(p)) crossGameRepeats++;
        }
      }
      for (const p of [...g.bluePicks, ...g.redPicks]) seen.add(p);
    }
  }
  return {
    multiGameSeries,
    totalGames,
    crossGameRepeats,
    priorLockChecks,
    blockedChecks,
    verifiedPct: priorLockChecks
      ? ((100 * blockedChecks) / priorLockChecks).toFixed(2) + "%"
      : "100.00%",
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

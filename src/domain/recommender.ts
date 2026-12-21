import {
  apply,
  attrition,
  locks,
  other,
  over,
  pinch,
  selected,
  sequence,
} from "./draftEngine";
import type { Data, Draft, Role, Side } from "./types";
import { metrics, pct } from "./scouting";
const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
export function recommend(d: Draft, data: Data) {
  const step = sequence[d.moves.length];
  if (!step || over(d)) return [];
  return rank(d, data, step.side, step.kind);
}
function rank(d: Draft, data: Data, actingSide: Side, kind: "Bans" | "Picks") {
  const target = kind === "Bans" ? other(actingSide) : actingSide;
  const team = data.teams.find((t) => t.id === d[`${target}TeamId`])!;
  const blocked = locks(d, actingSide),
    enemyPools = pinch(d, data.players, other(actingSide));
  const friends = selected(d, target, "Picks"),
    foes = selected(d, other(target), "Picks");
  const allies = data.champions.filter((c) => friends.includes(c.id));
  const signals = allies.flatMap((c) => [c.damageType, ...c.tags, ...c.roles]);
  const max = Math.max(1, ...data.champions.map((c) => c.games + c.bans));
  return data.champions
    .filter((c) => !blocked.has(c.id) && !d.moves.includes(c.id))
    .map((c) => {
      const scarcity = Math.max(
        0,
        ...enemyPools
          .filter((p) => p.left.includes(c.id))
          .map((p) => Math.min(50, 15 + 70 / p.left.length)),
      );
      const pressure = clamp((50 * (c.games + c.bans)) / max + scarcity);
      const balance = clamp(
        15 +
          (c.roles.some((r) => !signals.includes(r)) ? 30 : 0) +
          (signals.includes(c.damageType) ? 0 : 20) +
          18 *
            c.tags.filter(
              (t) =>
                ["ENGAGE", "FRONTLINE", "SCALING", "DISENGAGE"].includes(t) &&
                !signals.includes(t),
            ).length,
      );
      const deltas = [
        ...friends.map((f) => c.synergies[f]),
        ...foes.map((f) => c.counters[f]),
      ].filter((n) => n != null);
      const synergy = clamp(
        50 +
          (2 * deltas.reduce((a, b) => a + b - 50, 0)) /
            Math.max(1, deltas.length),
      );
      const affinity = team.topPicks.indexOf(c.id);
      const fpHit =
        d.moves.length === 6 &&
        (team.draftPriority?.firstPicks.some((p) => p.champ === c.id) ||
          (c.firstPickCount ?? 0) >= 15);
      const r5Hit =
        d.moves.length === 19 &&
        (team.draftPriority?.lastPicks.some((p) => p.champ === c.id) ||
          (c.lastPickCount ?? 0) >= 10);
      const slotBonus = fpHit || r5Hit ? 12 : 0;
      const fit = clamp(
        0.7 * pct(c[`${target}Wins`] + 2, c[`${target}Games`] + 4) +
          (affinity < 0 ? 0 : 30 - affinity) +
          slotBonus,
      );
      const factors = [pressure, balance, synergy, fit];
      const score = clamp(
        pressure * (kind === "Bans" ? 0.45 : 0.25) +
          balance * (kind === "Bans" ? 0.1 : 0.3) +
          synergy * 0.2 +
          fit * 0.25,
      );
      return { c, score, factors };
    })
    .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name))
    .slice(0, 5);
}
export type LookaheadReply = {
  champion: string;
  side: Side;
  kind: "Bans" | "Picks";
  score: number;
};
export type RecommendationWithLookahead = ReturnType<
  typeof recommend
>[number] & {
  reason: string;
  reply: LookaheadReply | null;
  callout: string | null;
};
export function recommendWithLookahead(
  d: Draft,
  data: Data,
): RecommendationWithLookahead[] {
  const step = sequence[d.moves.length];
  if (!step || over(d)) return [];
  return withCallouts(d, data, step.side, recommend(d, data), step.kind).map(
    (item) => {
      const next = apply(d, item.c.id);
      const nextStep = sequence[next.moves.length];
      const topReply =
        nextStep && !over(next) ? recommend(next, data)[0] : undefined;
      const reply: LookaheadReply | null =
        topReply && nextStep
          ? {
              champion: topReply.c.id,
              side: nextStep.side,
              kind: nextStep.kind,
              score: topReply.score,
            }
          : null;
      return { ...item, reply };
    },
  );
}
function withCallouts(
  d: Draft,
  data: Data,
  actingSide: Side,
  items: ReturnType<typeof recommend>,
  kind: "Bans" | "Picks" = "Bans",
) {
  const enemySide = other(actingSide);
  const enemyBefore = attrition(d, data)[enemySide];
  const enemyPlayers = data.players.filter(
    (p) => p.teamId === d[`${enemySide}TeamId`],
  );
  const activeTeam = data.teams.find((t) => t.id === d[`${actingSide}TeamId`])!;
  const target = kind === "Bans" ? enemySide : actingSide;
  const friends = selected(d, target, "Picks");
  const foes = selected(d, other(target), "Picks");
  const allies = data.champions.filter((c) => friends.includes(c.id));
  const total =
    data.manifest?.gamesCount ||
    data.series_index.reduce((sum, s) => sum + s.games.length, 0);
  return items.map((item) => {
    const { c } = item;
    const evidence: string[] = [];
    function strongest(
      ids: string[],
      rates: Record<string, number>,
      label: string,
    ) {
      const best = ids
        .filter((id) => rates[id] >= 55)
        .sort((a, b) => rates[b] - rates[a])[0];
      if (best) evidence.push(`${label} ${best} (${rates[best]}% WR)`);
    }
    strongest(friends, c.synergies, "Synergizes w/");
    strongest(foes, c.counters, "Counters");
    const threat = enemyPlayers
      .flatMap((p) =>
        p.championPool
          .filter((entry) => entry.championId === c.id && entry.games >= 2)
          .map((entry) => ({ name: p.name, wr: pct(entry.wins, entry.games) })),
      )
      .filter((entry) => entry.wr >= 60)
      .sort((a, b) => b.wr - a.wr)[0];
    let callout: string | null = null;
    const pinchedRole = enemyBefore.find(
      (row) => row.remaining.includes(item.c.id) && row.remaining.length <= 3,
    );
    if (pinchedRole) {
      evidence.push(
        `Squeezes ${pinchedRole.playerName}'s ${pinchedRole.role} pool (${pinchedRole.remaining.length - 1} left)`,
      );
      callout = "PINCHES " + pinchedRole.role.toUpperCase();
    } else if (item.c.roles.length > 1) {
      callout =
        "FLEX " +
        item.c.roles
          .slice(0, 2)
          .map((r) => (r === "Support" ? "Sup" : r === "Jungle" ? "Jg" : r))
          .join("/");
    } else {
      if (threat) {
        callout = "DENIES " + threat.wr + "% WR";
      } else if (
        d.moves.length === 6 &&
        (activeTeam.draftPriority?.firstPicks.some(
          (p) => p.champ === item.c.id,
        ) ||
          (item.c.firstPickCount ?? 0) >= 15)
      ) {
        callout = "FP1 PRIORITY";
      } else if (
        d.moves.length === 19 &&
        (activeTeam.draftPriority?.lastPicks.some(
          (p) => p.champ === item.c.id,
        ) ||
          (item.c.lastPickCount ?? 0) >= 10)
      ) {
        callout = "R5 COUNTER";
      }
    }
    if (!pinchedRole && threat)
      evidence.push(`Denies ${threat.name}'s ${threat.wr}% WR pick`);
    if (allies.length && !allies.some((a) => a.damageType === c.damageType))
      evidence.push("Adds missing " + c.damageType);
    const tag = ["ENGAGE", "FRONTLINE", "SCALING"].find(
      (t) => c.tags.includes(t) && !allies.some((a) => a.tags.includes(t)),
    );
    if (tag && allies.length)
      evidence.push("Covers " + tag[0] + tag.slice(1).toLowerCase());
    const presence = total
      ? pct(c.games + c.bans, total) + "%"
      : c.games + c.bans + " P/B";
    const reason =
      evidence.slice(0, 2).join(" · ") ||
      `High GRID presence (${presence}) & ${target} side fit`;
    return { ...item, callout, reason };
  });
}
export function autoFill(d: Draft, data: Data): Draft {
  let cur = d;
  for (let i = 0; i < 20; i++) {
    if (over(cur) || cur.moves.length >= 20) break;
    const top = recommend(cur, data)[0];
    if (!top) break;
    const next = apply(cur, top.c.id);
    if (next === cur) break;
    cur = next;
  }
  return cur;
}
export type HuddleBrief = {
  gameNumber: number;
  recommendedSide: Side;
  sideEdgePp: number;
  pinchedRoles: { role: Role; playerName: string; remaining: string[] }[];
  topBans: { champion: string; score: number; callout: string | null }[];
  lockedCount: number;
};
export function huddleBrief(d: Draft, data: Data): HuddleBrief {
  const ourSide = d.blueTeamId === d.ourTeamId ? "blue" : "red";
  const enemySide = other(ourSide);
  const ourTeam = data.teams.find((t) => t.id === d.ourTeamId)!;
  const delta = metrics(ourTeam, data).delta;
  const recommendedSide: Side = delta >= 0 ? "blue" : "red";
  const pinchedRoles = attrition(d, data)
    [enemySide].filter(
      (row) => row.totalComfort > 0 && row.remaining.length <= 4,
    )
    .sort((a, b) => a.remaining.length - b.remaining.length)
    .slice(0, 2)
    .map(({ role, playerName, remaining }) => ({
      role,
      playerName,
      remaining,
    }));
  const bans =
    !sequence[d.moves.length] || over(d)
      ? []
      : rank(d, data, ourSide, "Bans").slice(0, 3);
  const topBans = withCallouts(d, data, ourSide, bans).map(
    ({ c, score, callout }) => ({ champion: c.id, score, callout }),
  );
  return {
    gameNumber: d.history.length + 1,
    recommendedSide,
    sideEdgePp: Math.abs(delta),
    pinchedRoles,
    topBans,
    lockedCount: locks(d, ourSide).size,
  };
}

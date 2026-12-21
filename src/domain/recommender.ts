import { locks, other, over, pinch, selected, sequence } from "./draftEngine";
import type { Data, Draft } from "./types";
import { pct } from "./scouting";
const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
export function recommend(d: Draft, data: Data) {
  const step = sequence[d.moves.length];
  if (!step || over(d)) return [];
  const target = step.kind === "Bans" ? other(step.side) : step.side;
  const team = data.teams.find((t) => t.id === d[`${target}TeamId`])!;
  const blocked = locks(d, step.side),
    enemyPools = pinch(d, data.players, other(step.side));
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
      const fit = clamp(
        0.7 * pct(c[`${target}Wins`] + 2, c[`${target}Games`] + 4) +
          (affinity < 0 ? 0 : 30 - affinity),
      );
      const factors = [pressure, balance, synergy, fit];
      const score = clamp(
        pressure * (step.kind === "Bans" ? 0.45 : 0.25) +
          balance * (step.kind === "Bans" ? 0.1 : 0.3) +
          synergy * 0.2 +
          fit * 0.25,
      );
      return { c, score, factors };
    })
    .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name))
    .slice(0, 5);
}

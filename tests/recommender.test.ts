import { it, expect } from "vitest";
import { data, full, start, next } from "./fixture";
import {
  autoFill,
  huddleBrief,
  recommend,
  recommendWithLookahead,
} from "../src/domain/recommender";
import { locks, showcaseSeries, undo } from "../src/domain/draftEngine";
it("returns five deterministic normalized scores for both actions", () => {
  for (const d of [start, undo(full, 7), next]) {
    const list = recommend(d, data);
    expect(list.length).toBe(5);
    expect(list).toEqual(recommend(d, data));
    list.forEach(({ score, c, factors }, i) => {
      expect(factors).toHaveLength(4);
      expect([score, ...factors].every((x) => x >= 0 && x <= 100)).toBe(true);
      expect(score).toBeLessThanOrEqual(list[i - 1]?.score ?? 100);
      expect(locks(d, "blue").has(c.id) || d.moves.includes(c.id)).toBe(false);
    });
  }
});
it("stops at the winner step", () => expect(recommend(full, data)).toEqual([]));
it("computes deterministic 2-ply lookahead replies and callouts", () => {
  const d = showcaseSeries(data)!;
  const list = recommendWithLookahead(d, data);
  expect(list).toHaveLength(5);
  expect(list).toEqual(recommendWithLookahead(d, data));
  for (const item of list) {
    expect(item.reason.trim().length).toBeGreaterThan(0);
    expect(item.reply).not.toBeNull();
    expect(["blue", "red"]).toContain(item.reply!.side);
    expect(["Bans", "Picks"]).toContain(item.reply!.kind);
    expect(item.callout === null || typeof item.callout === "string").toBe(
      true,
    );
  }
});
it("auto-fills 20 legal moves with no duplicates or locked picks", () => {
  const d = showcaseSeries(data)!;
  const filled = autoFill(d, data);
  expect(filled.moves).toHaveLength(20);
  expect(new Set(filled.moves).size).toBe(20);
  const blocked = locks(d, "blue");
  expect(filled.moves.some((m) => blocked.has(m))).toBe(false);
});
it("produces deterministic FP1 (step 6) and R5 (step 19) priority recommendations", () => {
  const d = showcaseSeries(data)!;
  const atFP1 = { ...d, moves: autoFill(d, data).moves.slice(0, 6) };
  const atR5 = { ...d, moves: autoFill(d, data).moves.slice(0, 19) };
  for (const state of [atFP1, atR5]) {
    const res = recommendWithLookahead(state, data);
    expect(res).toHaveLength(5);
    expect(res).toEqual(recommendWithLookahead(state, data));
    expect(res.every((r) => r.score >= 0 && r.score <= 100)).toBe(true);
  }
});
it("builds a complete between-game 5-minute huddle brief", () => {
  const d = showcaseSeries(data)!;
  const h = huddleBrief(d, data);
  expect(h.gameNumber).toBe(5);
  expect(h.lockedCount).toBe(40);
  expect(["blue", "red"]).toContain(h.recommendedSide);
  expect(h.pinchedRoles).toEqual([]);
  expect(h.topBans).toHaveLength(3);
});
it("targets FlyQuest from C9's red side and honors Soft Fearless", () => {
  const d = { ...showcaseSeries(data)!, rule: "Soft Fearless" as const };
  expect(d.redTeamId).toBe(d.ourTeamId);
  expect(data.teams.find((t) => t.id === d.blueTeamId)?.shortName).toBe("FLY");
  const blocked = locks(d, "red");
  expect(blocked.size).toBe(20);
  // An off-pool Blue ban puts Red on the clock without changing either pool.
  const redBans = recommendWithLookahead(
    { ...d, moves: ["outside-pool"] },
    data,
  );
  const h = huddleBrief(d, data);
  expect(h.topBans).toEqual(
    redBans.slice(0, 3).map(({ c, score, callout }) => ({
      champion: c.id,
      score,
      callout,
    })),
  );
  expect(h.topBans.some((b) => blocked.has(b.champion))).toBe(false);
});
it("omits missing and deep comfort pools from lane pressure", () => {
  const players = data.players.map((p) => ({
    ...p,
    championPool: data.champions.slice(0, 5).map((c) => ({
      championId: c.id,
      games: 2,
      wins: 1,
      kills: 0,
      deaths: 0,
      assists: 0,
    })),
  }));
  expect(huddleBrief(start, { ...data, players }).pinchedRoles).toEqual([]);
  expect(huddleBrief(start, { ...data, players: [] }).pinchedRoles).toEqual([]);
  const shallow = players.map((p) => ({
    ...p,
    championPool: p.championPool.slice(
      0,
      { Top: 4, Jungle: 1, Mid: 3, Bot: 0, Support: 5 }[p.role],
    ),
  }));
  expect(
    huddleBrief(start, { ...data, players: shallow }).pinchedRoles.map(
      (r) => r.role,
    ),
  ).toEqual(["Jungle", "Mid"]);
});

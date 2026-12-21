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
  expect(h.pinchedRoles).toHaveLength(2);
  expect(h.topBans).toHaveLength(3);
});

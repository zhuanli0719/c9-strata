import { it, expect } from "vitest";
import { data, full, start, next } from "./fixture";
import { recommend } from "../src/domain/recommender";
import { locks, undo } from "../src/domain/draftEngine";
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

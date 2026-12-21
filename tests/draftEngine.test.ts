import { expect, it } from "vitest";
import {
  apply,
  branch,
  complete,
  locks,
  over,
  pinch,
  sequence,
  undo,
} from "../src/domain/draftEngine";
import { start, full, next, data } from "./fixture";
it("follows all four exact pro phases", () => {
  expect(sequence.map((s) => s.label).join(" ")).toBe(
    "B1 R1 B2 R2 B3 R3 B1 R1 R2 B2 B3 R3 R4 B4 R5 B5 R4 B4 B5 R5",
  );
  expect(sequence.map((s) => s.kind[0]).join("")).toBe("BBBBBBPPPPPPBBBBPPPP");
});
it("locks only the ten picks for both sides in hard", () => {
  for (const s of ["blue", "red"] as const)
    expect([...locks(next, s)]).toEqual([
      ...next.history[0].bluePicks,
      ...next.history[0].redPicks,
    ]);
  expect(apply(next, full.moves[6])).toBe(next);
  expect(apply(next, full.moves[0]).moves).toHaveLength(1);
});
it("soft follows club across side swaps", () => {
  const d = {
    ...next,
    blueTeamId: start.redTeamId,
    redTeamId: start.blueTeamId,
    rule: "Soft Fearless" as const,
  };
  expect(locks(d, "blue").has(full.moves[6])).toBe(false);
  expect(locks(d, "red").has(full.moves[6])).toBe(true);
  expect(locks(d, "blue").size).toBe(5);
});
it("standard has no carryover", () =>
  expect(locks({ ...next, rule: "Standard" }, "blue").size).toBe(0));
it("rejects repeated bans and illegal picks without modifying state", () => {
  for (const n of [1, 6, 10]) {
    const d = undo(full, n);
    expect(apply(d, full.moves[0])).toBe(d);
  }
  expect(apply(full, "extra")).toBe(full);
  expect(complete(start, "red")).toBe(start);
});
it("undo removes just the latest action", () => {
  expect(undo(full).moves).toEqual(full.moves.slice(0, -1));
  expect(full.moves.length).toBe(20);
  expect(undo(start)).toEqual(start);
});
it("ends BO3 at two wins", () =>
  expect(
    over({ ...next, format: 3, history: next.history.concat(next.history) }),
  ).toBe(true));
it("pinch counts only free picks with two games from G3", () => {
  const p = {
    ...data.players[0],
    teamId: start.redTeamId,
    championPool: [2, 2, 1, 3].map((games, i) => ({
      ...data.players[0].championPool[0],
      games,
      championId: "Test" + i,
    })),
  };
  const d = { ...next, history: next.history.concat(next.history) };
  expect(pinch(next, [p])[0].alert).toBe(false);
  expect(pinch(d, [p])[0].alert).toBe(false);
  expect(pinch(apply(d, "Test0"), [p])[0]).toMatchObject({
    alert: true,
    left: ["Test1", "Test3"],
  });
});
it("branches using the correct game sides and all earlier picks", () => {
  const s = data.series_index[0],
    d = branch(s, 1);
  expect(d.blueTeamId).toBe(s.games[1].blueTeamId);
  expect(locks(d, "red").size).toBe(10);
  expect(d.moves).toEqual([]);
});

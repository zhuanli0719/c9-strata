import { it, expect } from "vitest";
import { data } from "./fixture";
import { brief, metrics, rate, depth } from "../src/domain/scouting";
const t = data.teams.find((t) => t.id === "47351")!;
it("computes side rates, delta and breadth", () => {
  const sample = { ...t, blueGames: 10, blueWins: 7, redGames: 4, redWins: 1 };
  expect(rate(sample, "blue")).toBe(70);
  expect(metrics(sample, data).delta).toBe(45);
  expect(metrics(t, { ...data, players: [] }).readiness).toBe(0);
  expect(metrics(t, data).readiness).toBeLessThanOrEqual(100);
  expect(depth(t, data).map((r) => r.name)).toEqual([
    "Thanatos",
    "Blaber",
    "Loki",
    "Zven",
    "Vulcan",
  ]);
});
it("counts series by club even when sides switch", () => {
  const s = data.series_index[0],
    club = data.teams.find((x) => x.id === s.blueTeamId)!;
  expect(
    metrics(club, {
      ...data,
      series_index: [
        {
          ...s,
          games: [
            { ...s.games[0], winnerSide: "blue" },
            { ...s.games[1], redTeamId: club.id, winnerSide: "red" },
          ],
        },
      ],
    }).series,
  ).toBe(100);
});
it("generates four actionable brief lines", () => {
  const lines = brief(data.teams[0], t, data);
  expect(lines).toHaveLength(4);
  expect(lines[0].match(/games/g)).toHaveLength(3);
  expect(lines[1]).toMatch(/Choose (Blue|Red)/);
  expect(lines[2]).toMatch(/Baron|Herald/);
  expect(lines[3]).toContain("G3");
});
it("ships a substantial demo", () => {
  expect(data.teams.length).toBeGreaterThanOrEqual(12);
  expect(new Set(data.players.map((p) => p.id)).size).toBeGreaterThanOrEqual(
    60,
  );
  expect(data.champions.length).toBeGreaterThanOrEqual(70);
  expect(
    data.series_index.filter((s) => s.games.length >= 2).length,
  ).toBeGreaterThanOrEqual(24);
});

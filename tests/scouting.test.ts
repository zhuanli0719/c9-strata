import { it, expect } from "vitest";
import { data } from "./fixture";
import {
  brief,
  metrics,
  rate,
  depth,
  formatGold,
  zoneLabel,
} from "../src/domain/scouting";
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
it("generates five actionable brief lines", () => {
  const lines = brief(data.teams[0], t, data);
  expect(lines).toHaveLength(5);
  expect(lines[0].match(/games/g)).toHaveLength(3);
  expect(lines[1]).toMatch(/Choose (Blue|Red)/);
  expect(lines[2]).toMatch(/Baron|Herald/);
  expect(lines[3]).toContain("G3");
  expect(lines[4]).toMatch(/Primary carry:/);
});
it("identifies exactly one primary carry on Cloud9 Kia and formats map zones", () => {
  const rows = depth(t, data);
  expect(rows.filter((r) => r.primaryCarry)).toHaveLength(1);
  expect(formatGold(2400)).toBe("+2.4k");
  expect(formatGold(-1501)).toBe("−1.5k");
  expect(zoneLabel(0, 0)).toBe("Blue Base");
  expect(zoneLabel(11, 11)).toBe("Red Base");
  expect(zoneLabel(4, 7)).toBe("Top River / Grubs");
  expect(zoneLabel(7, 4)).toBe("Bot River / Dragon");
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
it("ships deep GRID telemetry on teams and Cloud9 starters", () => {
  expect(Number.isFinite(t.avgGoldDiff15)).toBe(true);
  expect(t.sideBias).toBeDefined();
  expect(t.sideBias!.topsidePct).toBeGreaterThanOrEqual(0);
  expect(t.sideBias!.topsidePct).toBeLessThanOrEqual(100);
  expect(t.earlyMap?.length).toBeGreaterThan(0);
  expect(t.draftPriority?.firstPicks.length).toBeGreaterThan(0);
  expect(t.draftPriority?.phase1Bans.length).toBeGreaterThan(0);
  expect(t.draftPriority?.lastPicks.length).toBeGreaterThan(0);
  const starters = data.players.filter((p) => p.teamId === t.id).slice(0, 5);
  expect(starters).toHaveLength(5);
  for (const p of starters) {
    expect(p.avgDmgPct).toBeGreaterThan(0);
    expect(p.avgGoldPct).toBeGreaterThan(0);
    expect(p.avgKpPct).toBeGreaterThan(0);
  }
});

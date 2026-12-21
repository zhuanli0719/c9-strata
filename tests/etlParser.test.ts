import { Buffer } from "node:buffer";
import { expect, it } from "vitest";
import {
  csv,
  objective,
  plateLane,
  scuttleSide,
  extract,
} from "../scripts/parser.mjs";
it("parses quoted delimiters, escaped quotes and blanks", () =>
  expect(csv('id,"x,y","a""b",')).toEqual(["id", "x,y", 'a"b', ""]));
it("distinguishes objectives from duplicate completion events", () => {
  expect(objective("player-completed-slayHextechDrake")).toBe("Dragon");
  expect(objective("team-destroyed-tower")).toBe("Tower");
  expect(objective("team-completed-destroyTower")).toBeUndefined();
  expect(objective("player-completed-slayVoidGrub")).toBe("Voidgrub");
});
it("maps turret plate lanes and scuttle crab sides", () => {
  expect(plateLane("player-completed-destroyTurretPlateTop1")).toBe("top");
  expect(plateLane("player-completed-destroyTurretPlateMid1")).toBe("mid");
  expect(plateLane("player-completed-destroyTurretPlateBot1")).toBe("bot");
  expect(plateLane("player-completed-destroyTower")).toBeUndefined();
  expect(scuttleSide("player-completed-slayRiftScuttlerTop")).toBe("top");
  expect(scuttleSide("player-completed-slayRiftScuttlerBot")).toBe("bot");
  expect(scuttleSide("player-completed-slayBaron")).toBeUndefined();
});
it("extracts GD@15, early kill coordinates, lane bias, and draft order", () => {
  const mkPlayers = (prefix: string) =>
    Array.from({ length: 5 }, (_, i) => ({
      id: `${prefix}${i}`,
      name: `${prefix}P${i}`,
      character: { name: `Champ${prefix}${i}` },
      position: { x: 12000 + i * 10, y: 3000 + i * 10 },
      kills: 1,
      deaths: 0,
      killAssistsGiven: 1,
      damagePercentage: 20,
      moneyPercentage: 20,
      killParticipation: 50,
      visionScorePerMinute: 1.5,
      forwardPercentage: 45,
    }));
  const bluePlayers = mkPlayers("B");
  const redPlayers = mkPlayers("R");
  const events = [
    {
      seriesId: "999",
      events: [
        {
          type: "player-killed-player",
          actor: { id: "B0", state: { side: "blue" } },
          target: { id: "R0" },
          seriesState: {
            games: [
              {
                id: "g1",
                clock: { currentSeconds: 320 },
                teams: [
                  { id: "tB", players: bluePlayers },
                  { id: "tR", players: redPlayers },
                ],
              },
            ],
          },
        },
        {
          type: "player-completed-destroyTurretPlateBot1",
          actor: { state: { side: "blue" } },
          seriesState: {
            games: [{ id: "g1", clock: { currentSeconds: 450 } }],
          },
        },
        {
          type: "player-completed-slayRiftScuttlerBot",
          actor: { state: { side: "blue" } },
          seriesState: {
            games: [{ id: "g1", clock: { currentSeconds: 500 } }],
          },
        },
        {
          type: "player-used-ability",
          seriesState: {
            games: [
              {
                id: "g1",
                clock: { currentSeconds: 905 },
                teams: [
                  { id: "tB", netWorth: 26500 },
                  { id: "tR", netWorth: 25000 },
                ],
              },
            ],
          },
        },
        {
          type: "series-ended-game",
          actor: { state: { format: "best-of-3" } },
          target: {
            state: {
              id: "g1",
              sequenceNumber: 1,
              startedAt: "2026-05-01T12:00:00Z",
              titleVersion: { name: "16.10" },
              clock: { currentSeconds: 1800 },
              draftActions: [
                {
                  sequenceNumber: 1,
                  type: "ban",
                  drafter: { id: "tB" },
                  draftable: { name: "Orianna" },
                },
                {
                  sequenceNumber: 7,
                  type: "pick",
                  drafter: { id: "tB" },
                  draftable: { name: "Azir" },
                },
                {
                  sequenceNumber: 20,
                  type: "pick",
                  drafter: { id: "tR" },
                  draftable: { name: "Sylas" },
                },
              ],
              teams: [
                {
                  id: "tB",
                  name: "Blue",
                  side: "blue",
                  won: true,
                  baronPowerPlays: [{ value: 3200 }],
                  visionScorePerMinute: 8.2,
                  players: bluePlayers,
                },
                {
                  id: "tR",
                  name: "Red",
                  side: "red",
                  won: false,
                  baronPowerPlays: [],
                  visionScorePerMinute: 7.4,
                  players: redPlayers,
                },
              ],
            },
          },
        },
      ],
    },
  ];
  const buf = Buffer.from(events.map((e) => JSON.stringify(e)).join("\n"));
  const res = extract(buf, { badLines: 0, skipped: 0 });
  expect(res.games).toHaveLength(1);
  const game = res.games[0].game as Record<string, unknown>;
  const { telemetry } = res.games[0];
  expect(game.goldDiff15).toBe(1500);
  expect(game.laneBias).toBe("Bot");
  expect(telemetry.earlyKills).toEqual([
    { side: "blue", x: 12000, y: 3000, fb: true },
  ]);
  expect(telemetry.draftOrder.firstPick).toEqual({
    teamId: "tB",
    champ: "Azir",
  });
  expect(telemetry.draftOrder.lastPick).toEqual({
    teamId: "tR",
    champ: "Sylas",
  });
  expect(telemetry.draftOrder.phase1Bans).toEqual([
    { teamId: "tB", champ: "Orianna" },
  ]);
});
it("isolates broken event lines", () => {
  const stats = { badLines: 0 };
  expect(extract(Buffer.from("bad player-killed-player"), stats).games).toEqual(
    [],
  );
  expect(stats.badLines).toBe(1);
});

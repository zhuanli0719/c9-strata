import { expect, it } from "vitest";
import {
  apply,
  attrition,
  auditFearlessCorpus,
  branch,
  compMatchup,
  compProfile,
  complete,
  flexAlerts,
  locks,
  opponentLockRead,
  over,
  pinch,
  planConflicts,
  draftMomentum,
  sequence,
  showcaseSeries,
  undo,
} from "../src/domain/draftEngine";
import { encodeDraft, decodeDraft, dossier } from "../src/domain/exporter";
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
it("loads the real C9 vs FLY G5 Silver Scrapes showcase with 40 locks", () => {
  const d = showcaseSeries(data);
  expect(d).not.toBeNull();
  expect(d!.history).toHaveLength(4);
  expect(d!.ourTeamId).toBe("47351");
  expect(locks(d!, "blue").size).toBe(40);
  expect(locks(d!, "red").size).toBe(40);
  expect(d!.note).toContain("40 Fearless locks");
});
it("tracks 5-role Fearless attrition counts and status", () => {
  const d = showcaseSeries(data)!;
  const result = attrition(d, data);
  expect(result.blue).toHaveLength(5);
  expect(result.red).toHaveLength(5);
  for (const row of [...result.blue, ...result.red]) {
    expect(row.burnedComfort + row.remaining.length).toBe(row.totalComfort);
    expect(["Deep", "Tight", "Pinched"]).toContain(row.status);
  }
});
it("profiles team comp damage split, archetype, and warnings", () => {
  const adChamps = data.champions
    .filter((c) => c.damageType === "AD" && !c.tags.includes("ENGAGE"))
    .slice(0, 3);
  const picksIdx = sequence
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.side === "blue" && s.kind === "Picks")
    .map(({ i }) => i);
  let d = start;
  let k = 0;
  for (let step = 0; step <= picksIdx[2]; step++) {
    const pickHere = picksIdx.includes(step);
    const id = pickHere
      ? adChamps[k++].id
      : data.champions.find(
          (c) => !d.moves.includes(c.id) && !adChamps.some((a) => a.id === c.id),
        )!.id;
    d = apply(d, id);
  }
  const profile = compProfile(d, data, "blue");
  expect(profile.count).toBe(3);
  expect(profile.ad).toBe(3);
  expect(profile.ap).toBe(0);
  expect(profile.warnings).toContain("Heavy AD");
  expect(profile.warnings).toContain("No Engage");
});
it("detects flex alerts and scores stylistic comp matchups", () => {
  expect(compMatchup(start, data)).toBeNull();
  const flexChamp = data.champions.find((c) => c.roles.length > 1)!;
  const d0 = showcaseSeries(data)!;
  const d = [
    data.champions.find((c) => !locks(d0, "blue").has(c.id) && c.id !== flexChamp.id)!,
    data.champions.filter((c) => !locks(d0, "blue").has(c.id) && c.id !== flexChamp.id)[1],
    data.champions.filter((c) => !locks(d0, "blue").has(c.id) && c.id !== flexChamp.id)[2],
    data.champions.filter((c) => !locks(d0, "blue").has(c.id) && c.id !== flexChamp.id)[3],
    data.champions.filter((c) => !locks(d0, "blue").has(c.id) && c.id !== flexChamp.id)[4],
    data.champions.filter((c) => !locks(d0, "blue").has(c.id) && c.id !== flexChamp.id)[5],
  ].reduce((acc, c) => apply(acc, c.id), d0);
  const picked = !locks(d, "blue").has(flexChamp.id) && !d.moves.includes(flexChamp.id)
    ? apply(d, flexChamp.id)
    : apply(d, data.champions.find((c) => !locks(d, "blue").has(c.id) && !d.moves.includes(c.id))!.id);
  const nextPick = data.champions.find((c) => !locks(picked, "red").has(c.id) && !picked.moves.includes(c.id))!;
  const both = apply(picked, nextPick.id);
  if (!locks(d, "blue").has(flexChamp.id) && !d.moves.includes(flexChamp.id)) {
    expect(flexAlerts(both, data, "blue").some((f) => f.championId === flexChamp.id)).toBe(true);
  }
  const m = compMatchup(both, data);
  expect(m).not.toBeNull();
  expect(m!.blueScore + m!.redScore).toBe(100);
  expect(m!.blueScore).toBeGreaterThanOrEqual(35);
  expect(m!.blueScore).toBeLessThanOrEqual(65);
});
it("propagates single-role claims through flex picks", () => {
  const picks = [full.moves[6], full.moves[9], full.moves[10]];
  const pools: (typeof data.champions)[number]["roles"][] = [
    ["Top", "Jungle", "Mid", "Bot"], ["Top", "Jungle"], ["Top"],
  ];
  const champions = data.champions.map((c) => ({
    ...c, roles: pools[picks.indexOf(c.id)] ?? c.roles,
  }));
  expect(flexAlerts(undo(full, 11), { ...data, champions }, "blue")).toEqual([
    { championId: picks[0], roles: ["Mid", "Bot"] },
  ]);
});
it("mirrors macro scores at ±125 gold", () => {
  const teams = data.teams.map((t) => ({
    ...t, avgGoldDiff15: t.id === full.blueTeamId ? 125 : 0,
  }));
  const d = undo(full, 8);
  const reversed = { ...d, blueTeamId: d.redTeamId, redTeamId: d.blueTeamId,
    moves: [...d.moves.slice(0, 6), d.moves[7], d.moves[6]] };
  const blueVsRed = compMatchup(d, { ...data, teams })!;
  const redVsBlue = compMatchup(reversed, { ...data, teams })!;
  expect(blueVsRed.blueScore).toBe(redVsBlue.redScore);
});
it("detects BURNED, ACTIVE, and DUPLICATE conflicts in series plans", () => {
  const burnedChamp = next.history[0].bluePicks[0];
  const activeChamp = data.champions.find(
    (c) => !locks(next, "blue").has(c.id),
  )!.id;
  const dupChamp = data.champions.find(
    (c) => !locks(next, "blue").has(c.id) && c.id !== activeChamp,
  )!.id;
  const d = {
    ...apply(next, activeChamp),
    plan: {
      2: [burnedChamp, dupChamp],
      3: [activeChamp, dupChamp],
    },
  };
  const conflicts = planConflicts(d);
  expect(
    conflicts.some(
      (c) => c.gameNumber === 2 && c.championId === burnedChamp && c.kind === "BURNED",
    ),
  ).toBe(true);
  expect(
    conflicts.some(
      (c) => c.gameNumber === 3 && c.championId === activeChamp && c.kind === "ACTIVE",
    ),
  ).toBe(true);
  expect(
    conflicts.filter((c) => c.championId === dupChamp && c.kind === "DUPLICATE"),
  ).toHaveLength(2);
  expect(planConflicts({ ...d, rule: "Standard" })).toEqual([]);
});
it("round-trips series plan in encodeDraft/decodeDraft and appends dossier section", () => {
  const champ = data.champions.find((c) => !locks(next, "blue").has(c.id))!.id;
  const plainHash = encodeDraft(next);
  expect(decodeDraft(plainHash, data)?.plan).toBeUndefined();
  const withPlan = { ...next, plan: { 3: [champ] } };
  const hash = encodeDraft(withPlan);
  const decoded = decodeDraft(hash, data);
  expect(decoded?.plan).toEqual({ 3: [champ] });
  expect(dossier(withPlan, data)).toContain("## Series Blueprint");
});
it("computes incremental draftMomentum steps and deltas", () => {
  const d = undo(full, 8);
  const m = draftMomentum(d, data);
  expect(m).toHaveLength(8);
  expect(m[0]).toMatchObject({ step: 1, label: "B1", delta: 0, blueScore: 50 });
  expect(m[7].blueScore).toBeGreaterThanOrEqual(35);
  expect(m[7].blueScore).toBeLessThanOrEqual(65);
  expect(m[7].delta).toBe(m[7].blueScore - m[6].blueScore);
});
it("reads latest opponent pick and audits Fearless corpus invariant", () => {
  expect(opponentLockRead(start, data)).toBeNull();
  const d = undo(full, 8);
  const read = opponentLockRead(d, data);
  expect(read).not.toBeNull();
  expect(read!.championId).toBe(full.moves[7]);
  expect(["TRUE ROSTER FLEX", "POCKET PICK", "SINGLE-ROLE", "META REACH"]).toContain(
    read!.verdict,
  );
  const audit = auditFearlessCorpus(data);
  expect(audit.multiGameSeries).toBeGreaterThanOrEqual(24);
  expect(audit.crossGameRepeats).toBe(0);
  expect(audit.blockedChecks).toBe(audit.priorLockChecks);
  expect(audit.verifiedPct).toBe("100.00%");
});

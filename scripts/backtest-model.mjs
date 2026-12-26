import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

async function loadDomain() {
  const esbuild = await import("esbuild");
  const entry = `
    export { apply, branch, locks, sequence, fresh } from "./src/domain/draftEngine.ts";
    export { recommend } from "./src/domain/recommender.ts";
  `;
  const result = await esbuild.build({
    stdin: { contents: entry, resolveDir: root, loader: "ts" },
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
    logLevel: "silent",
  });
  const code = result.outputFiles[0].text;
  const dataUrl =
    "data:text/javascript;base64," + Buffer.from(code, "utf8").toString("base64");
  return import(dataUrl);
}

function loadDataset() {
  const files = [
    "manifest.json",
    "teams.json",
    "players.json",
    "champions.json",
    "series_index.json",
  ];
  const genDir = resolve(root, "src/data/generated");
  const fbDir = resolve(root, "src/data/fallback");
  const useGen = files.every((f) => existsSync(resolve(genDir, f)));
  const dir = useGen ? genDir : fbDir;
  const read = (f) => JSON.parse(readFileSync(resolve(dir, f), "utf8"));
  return {
    folder: useGen ? "generated" : "fallback",
    data: {
      manifest: read("manifest.json"),
      teams: read("teams.json"),
      players: read("players.json"),
      champions: read("champions.json"),
      series_index: read("series_index.json"),
      live: useGen,
    },
  };
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

const pctStr = (num, den) =>
  den ? ((100 * num) / den).toFixed(2) + "%" : "0.00%";

const { apply, branch, locks, sequence, recommend } = await loadDomain();
const { folder, data } = loadDataset();

// 1. Hard Fearless Zero-Repeat Invariant across all multi-game series
let multiGameSeries = 0;
let totalGamesChecked = 0;
let crossGameRepeats = 0;
let lockChecksTotal = 0;
let lockChecksBlocked = 0;
const champSet = new Set(data.champions.map((c) => c.id));

for (const s of data.series_index) {
  if (s.games.length < 2) continue;
  multiGameSeries++;
  const seen = new Set();
  for (let gi = 0; gi < s.games.length; gi++) {
    const g = s.games[gi];
    totalGamesChecked++;
    const picks = [...g.bluePicks, ...g.redPicks];
    if (gi > 0) {
      const d = { ...branch(s, gi), rule: "Hard Fearless" };
      const locked = locks(d, "blue");
      for (const p of seen) {
        if (!champSet.has(p)) continue;
        lockChecksTotal++;
        if (locked.has(p) && apply(d, p) === d) {
          lockChecksBlocked++;
        }
      }
      for (const p of picks) {
        if (seen.has(p)) crossGameRepeats++;
      }
    }
    for (const p of picks) seen.add(p);
  }
}

// 2. Chronological hold-out evaluation
const dated = [...data.series_index]
  .filter((s) => !s.incomplete && s.date && s.games.length > 0)
  .sort((a, b) => a.date.localeCompare(b.date));
const holdout2026 = dated.filter((s) => s.date >= "2026-01-01");
const holdout =
  holdout2026.length >= 20
    ? holdout2026
    : dated.slice(Math.floor(dated.length * 0.75));
const splitLabel =
  holdout2026.length >= 20
    ? `2026+ chronological hold-out (${holdout[0].date.slice(0, 10)} → ${holdout[holdout.length - 1].date.slice(0, 10)})`
    : `Latest 25% chronological hold-out (${holdout[0]?.date.slice(0, 10) ?? "n/a"} → ${holdout[holdout.length - 1]?.date.slice(0, 10) ?? "n/a"})`;

// Naive baseline: global popularity (games + bans)
const globalPopRank = [...data.champions]
  .sort((a, b) => b.games + b.bans - (a.games + a.bans) || a.name.localeCompare(b.name))
  .map((c) => c.id);

let evalGames = 0;
let totalSteps = 0;
let stepTop5Hits = 0;
let baseStepTop5Hits = 0;
let p1BanSteps = 0;
let p1BanSetHits = 0;
let baseP1BanSetHits = 0;
let p1PickSteps = 0;
let p1PickSetHits = 0;
let baseP1PickSetHits = 0;
let fearlessG3PlusSteps = 0;
let fearlessG3PlusHits = 0;
const latenciesMs = [];

// Cap series replay only if huge? With 745 series / ~250 holdout it's fast, check exact runtime
const maxEvalGames = 400;

for (const s of holdout) {
  if (evalGames >= maxEvalGames) break;
  for (let gi = 0; gi < s.games.length; gi++) {
    if (evalGames >= maxEvalGames) break;
    const g = s.games[gi];
    if (
      g.blueBans.length !== 5 ||
      g.redBans.length !== 5 ||
      g.bluePicks.length !== 5 ||
      g.redPicks.length !== 5
    ) {
      continue;
    }
    const allIds = [...g.blueBans, ...g.redBans, ...g.bluePicks, ...g.redPicks];
    if (allIds.some((id) => !champSet.has(id))) continue;

    // Build real 20-move sequence matching exact pro phases
    const seqMoves = [
      g.blueBans[0],
      g.redBans[0],
      g.blueBans[1],
      g.redBans[1],
      g.blueBans[2],
      g.redBans[2],
      g.bluePicks[0],
      g.redPicks[0],
      g.redPicks[1],
      g.bluePicks[1],
      g.bluePicks[2],
      g.redPicks[2],
      g.redBans[3],
      g.blueBans[3],
      g.redBans[4],
      g.blueBans[4],
      g.redPicks[3],
      g.bluePicks[3],
      g.bluePicks[4],
      g.redPicks[4],
    ];
    if (new Set(seqMoves).size !== 20) continue;

    let d = { ...branch(s, gi), rule: "Hard Fearless" };
    const priorLocks = locks(d, "blue");
    if (seqMoves.some((id) => priorLocks.has(id))) continue;

    evalGames++;
    const p1BanSet = {
      blue: new Set(g.blueBans.slice(0, 3)),
      red: new Set(g.redBans.slice(0, 3)),
    };
    const p1PickSet = {
      blue: new Set(g.bluePicks.slice(0, 3)),
      red: new Set(g.redPicks.slice(0, 3)),
    };

    for (let i = 0; i < 20; i++) {
      const stepMeta = sequence[i];
      const actual = seqMoves[i];
      const blocked = locks(d, stepMeta.side);
      const t0 = performance.now();
      const recs = recommend(d, data);
      latenciesMs.push(performance.now() - t0);
      const top5 = recs.map((r) => r.c.id);

      const baseTop5 = [];
      for (const cid of globalPopRank) {
        if (!blocked.has(cid) && !d.moves.includes(cid)) {
          baseTop5.push(cid);
          if (baseTop5.length === 5) break;
        }
      }

      totalSteps++;
      const stepHit = top5.includes(actual);
      const baseHit = baseTop5.includes(actual);
      if (stepHit) stepTop5Hits++;
      if (baseHit) baseStepTop5Hits++;

      if (gi >= 2) {
        fearlessG3PlusSteps++;
        if (stepHit) fearlessG3PlusHits++;
      }

      if (stepMeta.phase === 1 && stepMeta.kind === "Bans") {
        p1BanSteps++;
        if (top5.some((id) => p1BanSet[stepMeta.side].has(id))) p1BanSetHits++;
        if (baseTop5.some((id) => p1BanSet[stepMeta.side].has(id)))
          baseP1BanSetHits++;
      } else if (stepMeta.phase === 1 && stepMeta.kind === "Picks") {
        p1PickSteps++;
        if (top5.some((id) => p1PickSet[stepMeta.side].has(id)))
          p1PickSetHits++;
        if (baseTop5.some((id) => p1PickSet[stepMeta.side].has(id)))
          baseP1PickSetHits++;
      }

      const next = apply(d, actual);
      if (next === d) break;
      d = next;
    }
  }
}

const report = {
  dataset: folder,
  manifest: data.manifest,
  fearlessInvariant: {
    multiGameSeries,
    totalGamesChecked,
    crossGameRepeats,
    lockChecksTotal,
    lockChecksBlocked,
    lockEnforcementPct: pctStr(lockChecksBlocked, lockChecksTotal),
  },
  holdout: {
    split: splitLabel,
    holdoutSeries: holdout.length,
    evaluatedGames: evalGames,
    evaluatedSteps: totalSteps,
    phase1BanSetTop5Hit: pctStr(p1BanSetHits, p1BanSteps),
    baselinePhase1BanSetTop5Hit: pctStr(baseP1BanSetHits, p1BanSteps),
    phase1PickSetTop5Hit: pctStr(p1PickSetHits, p1PickSteps),
    baselinePhase1PickSetTop5Hit: pctStr(baseP1PickSetHits, p1PickSteps),
    overallStepTop5Recall: pctStr(stepTop5Hits, totalSteps),
    baselineStepTop5Recall: pctStr(baseStepTop5Hits, totalSteps),
    fearlessG3PlusStepTop5Recall: pctStr(
      fearlessG3PlusHits,
      fearlessG3PlusSteps,
    ),
    medianLatencyMs: Number(median(latenciesMs).toFixed(3)),
  },
};

console.log("=== C9 Strata Backtest Report ===");
console.log(`Dataset: ${report.dataset} (${data.manifest.gamesCount} games / ${data.manifest.seriesCount} series)`);
console.log(`Split: ${report.holdout.split}`);
console.log(
  `Fearless Invariant: ${report.fearlessInvariant.multiGameSeries} multi-game series (${report.fearlessInvariant.totalGamesChecked} games) · ${report.fearlessInvariant.crossGameRepeats} cross-game repeats · ${report.fearlessInvariant.lockChecksBlocked}/${report.fearlessInvariant.lockChecksTotal} prior picks blocked (${report.fearlessInvariant.lockEnforcementPct})`,
);
console.log(
  `Hold-out (${report.holdout.evaluatedGames} games / ${report.holdout.evaluatedSteps} steps):`,
);
console.log(
  `  • Phase-1 Ban Set Top-5 Hit:   ${report.holdout.phase1BanSetTop5Hit}  (baseline: ${report.holdout.baselinePhase1BanSetTop5Hit})`,
);
console.log(
  `  • Phase-1 Pick Set Top-5 Hit:  ${report.holdout.phase1PickSetTop5Hit}  (baseline: ${report.holdout.baselinePhase1PickSetTop5Hit})`,
);
console.log(
  `  • Overall 20-step Top-5 Hit:   ${report.holdout.overallStepTop5Recall}  (baseline: ${report.holdout.baselineStepTop5Recall})`,
);
console.log(
  `  • Fearless G3–5 Top-5 Hit:     ${report.holdout.fearlessG3PlusStepTop5Recall}  (${fearlessG3PlusSteps} steps)`,
);
console.log(`  • Median Step Latency:         ${report.holdout.medianLatencyMs} ms`);
console.log("\nJSON_SUMMARY=" + JSON.stringify(report));

# C9 Strata — LoL Fearless Draft & Macro Scouting War Room

Cloud9 × JetBrains · Sky's The Limit 2026 · Category 2. A static React 19 / TypeScript coaching workspace. Scout a matchup, replay a historical series from any game, then compare alternative drafts and print a match sheet.

Live demo: https://c9-strata.vercel.app · Repository: https://github.com/zhuanli0719/c9-strata. Screenshots to attach: G2 lock strip, scouting comparison, archive replay and WebStorm test output.

## Quick Start

Node 24 + npm. From the project root in PowerShell:

```powershell
$env:npm_config_cache = 'G:\c9_hackathon\.npm-cache'
$env:TEMP = 'G:\Temp'
$env:TMP = 'G:\Temp'
$env:STL_DATA_DIR = 'G:\c9_hackathon\stl-hackathon-2026-grid-starter'
npm install
npm run etl    # optional, local licensed dataset only
npm run dev    # http://localhost:5173
```

In a second shell with the same environment, run `npm run test`, `npm run build` and optionally `node scripts/smoke.mjs` with the dev server running and Microsoft Edge installed. Set BROWSER_CHANNEL=chrome to use Chrome. Vite outputs **dist/**. Deploy a clean checkout on Vercel with build command `npm run build` and output directory `dist`. No ETL step, server or API key required.

### Coach walkthrough

1. Choose BO3 / BO5 and a ruleset before the opener. Blue starts as Cloud9. Side swaps preserve club identity. Select a champion or Apply. Click a filled slot or earlier step to rewind. Timer is advisory, 30 seconds per action.
2. After action 20 select the winner and advance. Hard locks every prior pick, Soft only that club's picks, Standard none. Bans expire. First to two/three wins ends the series. Save Branch before replaying a completed game; replay discards subsequent games. Compare two saved branches or restore one. Notes and branches stay in browser storage when saved; export Markdown, JSON or print the Coach Sheet.
3. Macro Scouting compares the matchup. Series Archive → expand a series → branch from any game. Replay keeps historical picks and actual side changes before that game, not its draft. BO1 becomes a BO3 practice opener.

## Data Compliance

No raw GRID streams, raw CSVs, assets or starter checkout are distributed. Keep the starter outside this repository, read-only. Only derived champion/team/player statistics, significant matchup summaries and compact game-level draft/first-objective summaries ship in the snapshot. The MIT license covers project code, not external data or marks. Riot icons load from Data Dragon with local role-colored SVG initials underneath.

The ETL resolves STL_DATA_DIR or the sibling starter directory. A missing lol directory exits successfully. It reads one file at a time via Node zstd, skips malformed candidate lines and reports corrupt files, incomplete rosters and peak RSS. Generated JSON is ignored. `npm run etl -- --snapshot` intentionally refreshes the curated fallback. **GRID LIVE** means local generated aggregates, not a streaming feed. **DEMO SNAPSHOT** uses the committed selection of clubs and their complete multi-game head-to-head series. Club/player statistics use the broader source window, while series WR uses only complete series in the loaded archive. Unvalidated but structurally usable games are flagged and included. Incomplete series are labeled and excluded from series WR.

## JetBrains Tools & Methodology

The WebStorm project includes Dev Server, Run Tests, Build GRID Aggregates and Production Build npm configurations under .idea/runConfigurations. Local workspace preferences remain private. Codex inspected event samples, implemented the workflow and ran CLI and headless browser checks. JetBrains Air is a proposed independent review step; see [case study](AI_WORKFLOW_CASE_STUDY.md) for evidence and remaining screenshots. See [design notes](design-system.md) for density and color decisions.

### Reading the numbers

- Role is estimated per player/club by plurality of champion lane priors; the most-played player represents each lane, not necessarily today's starter. Champion roles use observed distribution (≥12% and ≥2 games); tags and damage are heuristic. Player comfort means 3+ games for readiness, 2+ for the G3–5 pinch alert. Readiness sums up to 10 unique points and 10 comfort points (two per comfort pick) per role.
- First-objective rates divide first acquisitions by all team games. Baron conversion = wins after first Baron / first Barons secured. Tempo = share of kills, towers, dragons, grubs, Heralds and Barons before 15, 15–25 and after 25 minutes, not a gold or win prediction. Zero denominators default to zero.
- The explainable recommender is deterministic, not a trained model. Ban weights: pressure 45%, balance 10%, synergy 20%, fit 25%; picks: 25/30/20/25. Pressure combines global presence with unlocked enemy comfort scarcity. Balance rewards missing roles, damage and utility. Pair deltas use frequent co-picks and opposing matchups (minimum five games, up to twelve per champion per category), neutral when unknown. Fit uses side WR with two prior wins and losses plus club preference. Bans evaluate the opponent's draft. Scores are rankings, not win probabilities.

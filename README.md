# C9 Strata — LoL Fearless Draft & Macro Scouting War Room

Cloud9 × JetBrains · Sky's The Limit 2026 · Category 2. A static React 19 / TypeScript coaching workspace built on official GRID esports data. Scout a matchup, jump straight into a real LCS Playoffs Game 5 Silver Scrapes 40-lock board, compare 2-ply AI draft branches, and print a match sheet.

**Live demo:** https://c9-strata.vercel.app · **Repository:** https://github.com/zhuanli0719/c9-strata

![C9 Strata — G5 Silver Scrapes Fearless War Room](docs/screenshots/01-fearless-war-room-g5.png)

## What Makes C9 Strata Stand Out

1. **One-Click Real LCS G5 Silver Scrapes (40 Fearless Locks):** Click `C9 vs FLY G5 (2–2)` to load the actual May 23, 2026 LCS Split 2 Playoffs Game 5 (`seriesId 2953533`, FlyQuest vs Cloud9 Kia) with all 40 champions from Games 1–4 locked under Hard Fearless rules—no manual setup required.
2. **Interactive 5-Role Fearless Attrition Matrix:** Side-by-side role cards track burned vs. remaining comfort picks (`games >= 2`) for every lane (`Deep` / `Tight` / `Pinched`). Click any role card to isolate the opponent's remaining comfort champions directly inside the Champion Pool with a clearable filter chip.
3. **2-Ply Opponent Lookahead & Live Comp Telemetry:** Every top-5 AI recommendation simulates the move forward to preview the opponent's best next reply (`Next reply → BLUE PICK Gnar (55)`), attaches tactical callouts (`PINCHES MID`, `FLEX Top/Jg`, `DENIES 100% WR`), and pairs with `Auto-Fill` to simulate a complete 20-step draft instantly. Under each side's picks sits a live damage-split bar (`AD` / `AP` / `MIXED`), archetype classification, tactical badges (`ENG` / `FRONT` / `SCALE` / `DIS`), and draft warnings (`Heavy AD`, `No Engage`, `No Frontline`).

| Macro Scouting Comparison | Series Archive & Replay Branching |
| --- | --- |
| ![Macro Scouting](docs/screenshots/02-macro-scouting.png) | ![Series Archive](docs/screenshots/03-series-archive.png) |

## Quick Start

Node 24 + npm. From the project root in PowerShell:

```powershell
$env:npm_config_cache = 'G:\c9_hackathon\.npm-cache'
$env:TEMP = 'G:\Temp'
$env:TMP = 'G:\Temp'
$env:STL_DATA_DIR = 'G:\c9_hackathon\stl-hackathon-2026-grid-starter'
npm install
npm run etl    # optional, local licensed dataset only
npm run dev    # http://127.0.0.1:5173
```

In a second shell with the same environment, run `npm run test -- --run`, `npm run build`, and optionally `node scripts/smoke.mjs` with the dev server running and Microsoft Edge installed. Set `BROWSER_CHANNEL=chrome` to use Chrome. Vite outputs `dist/`. Deploy a clean checkout on Vercel with build command `npm run build` and output directory `dist`. No ETL step, server, or API key required.

### Coach Walkthrough

1. Choose BO3 / BO5 and a ruleset before the opener—or click `C9 vs FLY G5 (2–2)` to jump straight into a real 40-lock Game 5 Silver Scrapes board. Side swaps preserve club identity. Select a champion, click `Apply`, or hit `Auto-Fill` to step out all 20 actions. Click a filled slot or earlier step to rewind.
2. Click any lane in the **5-Role Fearless Attrition** matrix to isolate the opponent's remaining comfort champions inside the Champion Pool. Watch the **Comp Telemetry** strip update damage balance, archetype, and warnings after every pick.
3. After action 20 select the winner and advance. Hard Fearless locks every prior pick, Soft only that club's picks, Standard none. Bans expire. Save what-if branches, compare two side by side, restore one, export Markdown (including `## Comp Telemetry`) / JSON, or print the Coach Sheet.
4. Open **Macro Scouting** for objective radar, tempo curves, side win rates, pre-match coach brief, and role pool depth. Open **Series Archive**, expand any historical series, and branch directly into the simulator from any game.

## Data Compliance

No raw GRID streams, raw CSVs, assets, or starter checkout are distributed. Keep the starter outside this repository, read-only. Only derived champion/team/player statistics, significant matchup summaries, and compact game-level draft/first-objective summaries ship in the snapshot. The MIT license covers project code, not external data or marks. Riot icons load from Data Dragon with local role-colored SVG initials underneath.

The ETL resolves `STL_DATA_DIR` or the sibling starter directory. A missing `lol/` directory exits successfully. It reads one file at a time via Node 24 zstd, skips malformed candidate lines, and reports corrupt files, incomplete rosters, and peak RSS. Generated JSON is gitignored. `npm run etl -- --snapshot` intentionally refreshes the curated fallback. **GRID LIVE · 1,738 GAMES** indicates local generated aggregates across all 745 series / 45 teams; **GRID DATA · 540 GAMES** indicates the committed offline selection of 16 clubs and 182 complete multi-game head-to-head series served on Vercel.

## JetBrains Tools & Methodology

The WebStorm 2026.3.2 project includes shared npm run configurations (`Dev Server`, `Run Tests`, `Build GRID Aggregates`, and `Production Build`) under `.idea/runConfigurations/`. Local workspace preferences remain private. See [AI_WORKFLOW_CASE_STUDY.md](AI_WORKFLOW_CASE_STUDY.md) for the full AI-assisted engineering story and verified test results. See [design-system.md](design-system.md) for density and color decisions.

### Reading the Numbers

- Role is estimated per player/club by plurality of champion lane priors; the most-played player represents each lane, not necessarily today's starter. Champion roles use observed distribution (≥12% and ≥2 games); tags and damage are heuristic. Player comfort means 3+ games for readiness, 2+ for the G3–5 pinch alert and attrition matrix. Readiness sums up to 10 unique points and 10 comfort points (two per comfort pick) per role.
- First-objective rates divide first acquisitions by all team games. Baron conversion = wins after first Baron / first Barons secured. Tempo = share of kills, towers, dragons, grubs, Heralds, and Barons before 15, 15–25, and after 25 minutes. Zero denominators default to zero.
- The explainable recommender is deterministic, not a trained model. Ban weights: pressure 45%, balance 10%, synergy 20%, fit 25%; picks: 25/30/20/25. Pressure combines global presence with unlocked enemy comfort scarcity. Balance rewards missing roles, damage, and utility. Pair deltas use frequent co-picks and opposing matchups (minimum five games, up to twelve per champion per category), neutral when unknown. Fit uses side WR with two prior wins and losses plus club preference. 2-ply lookahead evaluates the opponent's top deterministic response after each candidate action. Scores are rankings, not win probabilities.

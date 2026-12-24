# C9 Strata — LoL Fearless Draft & Macro Scouting War Room

Cloud9 × JetBrains · Sky's The Limit 2026 · Category 2. A static React 19 / TypeScript coaching workspace built on official GRID esports data. Combine an **interactive Summoner's Rift early-game tactical map**, **Draft Priority & Carry DNA**, and a **live 2-ply Fearless Draft War Room**—zero spreadsheet chaos, zero server required.

**Live demo:** https://c9-strata.vercel.app · **Demo video:** https://youtu.be/isndsenKAjk · **Repository:** https://github.com/zhuanli0719/c9-strata

![C9 Strata — Interactive Summoner's Rift Tactical Map & Macro Scouting](docs/screenshots/02-macro-scouting.png)

## What Makes C9 Strata Stand Out

1. **Interactive Summoner's Rift Early-Game Tactical Map (`<15m` GRID Coordinates):** Aggregates official GRID kill & First Blood positions into a 12×12 tactical grid (`Blue base` bottom-left, `Red base` top-right). Toggle `Compare` / team solo views and `All <15m` / `First Bloods`, hover or click any zone for exact skirmish counts (with a 1-click **`Clear zone`** reset), and read **Topside vs. Botside bias** derived from turret plates and river scuttle control.
2. **Pro-Grade Scouting KPIs, Head-to-Head History & Carry DNA:** Tracks **`GD@15`**, **`Baron PP`**, **`Vis/min`**, **Head-to-Head Matchup Record** (e.g., 9 complete C9 vs. FLY series with 1-click `Replay Decider`), **`FP1 First Picks`**, **`P1 Bans`**, **`R5 Last Counters`**, and per-player **`GOLD%` / `KP%` / `TOT DMG%*` / `Vis/m`** with automatic `CARRY` identification across Top/Mid/Bot.
3. **One-Click Real LCS G5 Silver Scrapes + 5-Min Between-Game Huddle:** Click `C9 vs FLY G5 (2–2)` (or the zero-friction quick-start strip) to load the real May 23, 2026 LCS Split 2 Playoffs Game 5 (`seriesId 2953533`) with all 40 champions locked. The **Between-Game 5-Min Huddle** card summarizes recommended side edge, the 2 most-pinched enemy roles (click to isolate), clickable opening target actions, and 1-click **`Copy Discord Huddle`** Markdown export for coaching staff.
4. **Explainable 2-Ply AI, Champion Intel Hover & Shareable Links:** Every top-5 recommendation pairs `FP1`/`R5` priority signals with a **1-line tactical rationale** (synergy/counter WR, comfort pinch, or comp fill) and 2-ply opponent lookahead. Hover any champion for live **P/B presence, side WR, FP1/R5 counts, and roster mastery**. Copy a **Share Link (`#draft=...`)** to reload the exact 40-lock board, moves, and coach notes on any device—wrapped in a neutral-dark **`de-ai-ui`** craft system (`Plus Jakarta Sans` + `JetBrains Mono`, `tabular-nums`, equal 3-column charts, `45°` hatch bars), **Data Dragon `16.24.1`** portraits, slow-network `<Suspense>` + `ViewErrorBoundary` resilience with idle/hover prefetch, keyboard shortcuts (`/`, `1–5`, `Z`, `Esc`), toast feedback, and executive print layout.
5. **Series Archive with `GD@15` & Strongside Badges:** Every historical game displays exact `GD@15` lead and `Top`/`Bot Strongside` tags alongside one-click `Branch into Fearless Simulator`.

| Fearless Draft War Room (G5 · 40 Locks · Huddle · Matchup Meter) | Series Archive (`GD@15` & Strongside) |
| --- | --- |
| ![Fearless Draft War Room](docs/screenshots/01-fearless-war-room-g5.png) | ![Series Archive](docs/screenshots/03-series-archive.png) |

![Draft Priority DNA & Role Pool Carry Table](docs/screenshots/04-draft-priority-and-carry.png)

## JetBrains Tools & Verification Proof

Built, reviewed, and verified in **WebStorm 2026.3.2** with **JetBrains Air** (running Codex `GPT-6.3-Astra`) and four shared npm run configurations under `.idea/runConfigurations/` (`Dev Server`, `Run Tests`, `Build GRID Aggregates`, and `Production Build`). Keyboard shortcuts (`/`, `1–5`, `Z`, `Esc`), clickable Huddle target actions, and frosted toast feedback make live draft simulation effortless.

| WebStorm 2026.3.2 · Split-Pane TypeScript & Run Tests (36/36 Passed) | WebStorm 2026.3.2 · Split-Pane TSX & Git Diff (`5e27a99`) |
| --- | --- |
| ![WebStorm 2026.3.2 + Run Tests (36/36 Passed)](docs/screenshots/05-webstorm-air-tests.png) | ![WebStorm Git History & Diff](docs/screenshots/06-webstorm-air-workspace.png) |

See [AI_WORKFLOW_CASE_STUDY.md](AI_WORKFLOW_CASE_STUDY.md) for the full AI-assisted engineering story and all 4 rounds of real bugs caught.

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

In a second shell with the same environment, run `npm run test -- --run`, `npm run build`, and optionally `node scripts/smoke.mjs` with the dev server running and Microsoft Edge installed. Set `BROWSER_CHANNEL=chrome` to use Chrome. Vite outputs `dist/`. Deploy cleanly on Vercel with build command `npm run build` and output directory `dist`—no ETL step, server, or API key required.

## Data Compliance & Honest Analytics

No raw GRID streams, raw CSVs, assets, or starter checkout are distributed. Only derived aggregates (12×12 spatial bins, averages, priority counts, and compact game-level draft/first-objective summaries) ship in `src/data/fallback/`. Local `src/data/generated/` is gitignored.

- **`● GRID LIVE · 1,738 GAMES`**: local aggregates built from all 745 series / 45 teams / 156 champions (`badLines: 0`, `failed: 0`, `363 MiB` peak RSS).
- **`● GRID DATA · 540 GAMES`**: committed offline snapshot of 16 major organizations and 182 complete multi-game series served on Vercel.
- **`TOT DMG%` note:** GRID's LoL summary feed leaves `damageDealtTargets` empty, so `damagePercentage` reflects total output share (including PvE/objectives). C9 Strata labels it honestly as `TOT DMG%*` and ranks **Primary Carry** strictly by **`GOLD%` + `KP%`** across carry lanes.

## JetBrains Tools & Methodology

The WebStorm 2026.3.2 project includes shared npm run configurations (`Dev Server`, `Run Tests`, `Build GRID Aggregates`, and `Production Build`) under `.idea/runConfigurations/`. See [AI_WORKFLOW_CASE_STUDY.md](AI_WORKFLOW_CASE_STUDY.md) for the engineering story, real data bugs caught, and verified test output.

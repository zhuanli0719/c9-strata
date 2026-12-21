# C9 Strata · Best AI-Driven Workflow Story ($1,000 Bonus)

## The Mistake That a Green Build Missed

The brief called for a role-by-role Fearless warning. A sample GRID result listed five players in familiar lane order, but the event schema did not actually promise that order. The first aggregate put Vulcan in Top and Blaber in Mid. The program compiled, and both names were real. The coaching advice would still have been wrong.

Our AI coding workflow compared roster samples with the first full aggregation, replaced array positions with a player-by-club vote across champion role priors, and added a Cloud9 regression assertion covering all five roles (`Thanatos`, `Blaber`, `Loki`, `Zven`, `Vulcan`). Role attribution remains an explicit inference: flex picks and substitutes can shift it, so the UI reports historical pool depth rather than claiming an official lineup.

## Engineering Workflow & Concrete Verification

1. **WebStorm project setup.** Configured WebStorm 2026.3.2 (`.idea/` committed with private workspace files excluded) with four shared npm run configurations (`Dev Server`, `Run Tests`, `Build GRID Aggregates`, and `Production Build`) under `.idea/runConfigurations/`. The specification became executable gates: exact 20-step pick/ban order, identity-aware side swaps, legal undo, deterministic recommendations, and strict GRID data isolation.
2. **Schema before implementation.** Inspected all six CSV headers and the first ten decompressed event envelopes. An envelope contains multiple actions. The parser counts tower destruction rather than its duplicate completion notification, uses final draft actions and the game clock (not elapsed wall time), and skipped one invalid session with six named champions on one side and four on the other instead of imputing it.
3. **High-signal product upgrades.** Following a judging-criteria audit against Category 2 (draft speed, coach clarity, and immediate "wow" factor), we shipped four targeted upgrades in one focused pass:
   - One-click **`C9 vs FLY G5 (2–2)`** showcase loading real LCS Split 2 Playoffs Game 5 (`seriesId 2953533`, 40 Fearless locks).
   - Interactive **5-Role Fearless Attrition Matrix** with click-to-filter enemy comfort isolation in the Champion Pool.
   - **Live Comp Telemetry** strip under both teams (`AD`/`AP`/`MIXED` stacked bar, archetype label, tactical badges, and `Heavy AD` / `Heavy AP` / `No Engage` / `No Frontline` warnings) plus matching Markdown dossier export.
   - **2-Ply Opponent Lookahead** (`Next reply → BLUE PICK Gnar (55)` + `PINCHES` / `FLEX` / `DENIES` callouts) and one-click **`Auto-Fill`**, plus instant-render Recharts charts (`isAnimationActive={false}`) so tempo curves render completely on tab switch.
4. **Independent headless verification.** Playwright/Edge verified `● GRID LIVE · 1,738 GAMES`, zero console errors, zero horizontal overflow across `390px`, `1280×720`, and `1440×900`, `C9 vs FLY G5 (2–2)` (40 `FEARLESS` badges), attrition filter chip toggling, `Auto-Fill` reaching 20 legal moves, G1→G2 lock transitions, branch save/restore, Markdown export containing `## Comp Telemetry`, Macro Scouting charts, and Series Archive replay.

## Visual Proof

![C9 Strata — G5 Silver Scrapes Fearless War Room](docs/screenshots/01-fearless-war-room-g5.png)

| Macro Scouting Comparison | Series Archive & Replay Branching |
| --- | --- |
| ![Macro Scouting](docs/screenshots/02-macro-scouting.png) | ![Series Archive](docs/screenshots/03-series-archive.png) |

## Reproduction Card

- **Live production URL:** https://c9-strata.vercel.app (Vercel production build `READY` in ~17s, public HTTP 200, no auth wall)
- **Repository:** https://github.com/zhuanli0719/c9-strata (`main`, zero raw GRID files tracked)
- **Local GRID ETL:** Node 24.22.1 · 745 series files read sequentially · 1,738 accepted games · 45 teams · 156 champions · ~325 MiB peak RSS
- **Committed offline snapshot:** 16 organizations · 182 complete multi-game series · 540 games (displayed as `GRID DATA · 540 GAMES`)
- **Automated tests:** Vitest **4/4 files, 23/23 tests passing** (`1.38s`) covering draft order, Hard/Soft/Standard locks, G5 showcase (40 locks), 5-role attrition, comp telemetry warnings, deterministic 2-ply lookahead, `Auto-Fill`, scouting briefs, and ETL parsing
- **Production build:** `tsc --noEmit && vite build` — 0 TypeScript errors, 0 chunk warnings (`4.77s`)
- **IDE & toolchain:** WebStorm 2026.3.2 (`.idea/runConfigurations/*.xml`), Codex CLI for initial scaffolding/data inspection, Playwright + Microsoft Edge for end-to-end smoke checks and 1440p visual verification

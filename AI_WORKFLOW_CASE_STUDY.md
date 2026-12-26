# C9 Strata · Best AI-Driven Workflow Story ($1,000 Bonus)

## Four Real Bugs That a Green Build Missed

### Catch #1 — Silent Role-Order Corruption
The brief called for a role-by-role Fearless warning. A sample GRID result listed five players in familiar lane order, but the event schema did not actually promise that order. Our first build compiled cleanly with zero errors—yet silently placed Vulcan in Top and Blaber in Mid. Real player names, completely wrong coaching advice.

We caught it by cross-checking roster samples against the full aggregation, replaced array positions with a player-by-club plurality vote across champion role priors, and locked it down with a Cloud9 regression test covering all five starters (`Thanatos`, `Blaber`, `Loki`, `Zven`, `Vulcan`).

### Catch #2 — PvE-Inflated `damagePercentage` in Stage 1 ETL
When we added pro carry metrics (`DMG%`, `GOLD%`, `KP%`, `Vis/m`), our very first sanity check on real Cloud9 Kia series `2953533` printed something suspicious: **Blaber (Lee Sin) showed `36.6%` damage while Zven (Corki) showed `21.0%`**. Inspecting the raw `series-ended-game` payload revealed `damageDealtTargets: []`—meaning GRID's `damagePercentage` in this feed includes **PvE/objective/minion damage**, heavily inflating junglers over laners.

Instead of mislabeling it as champion `DMG%` and misleading coaches, we:
1. Labeled the column honestly as **`TOT DMG%*`** with an explanatory tooltip and footnote.
2. Ranked **`CARRY`** strictly by **`GOLD%` + `KP%`** across carry lanes (`Top` / `Mid` / `Bot`).
3. Added regression assertions verifying `depth(c9, data)` flags **exactly one** Primary Carry.

### Catch #3 — Live WebStorm + JetBrains Air Code Review (4 Edge-Case Bugs Fixed)
Running an adversarial review directly inside **JetBrains Air** (`Codex · GPT-6.3-Astra` inside WebStorm 2026.3.2) uncovered 4 subtle side-swap & draft-state bugs even after 30 green tests:
1. **High — Red-side `huddleBrief.topBans` (`recommender.ts`):** When Cloud9 was on Red side (as in G5 vs. FlyQuest), opening bans evaluated Blue's turn instead of Red's—potentially recommending banning our own champions or ignoring Red's Soft Fearless locks. Fixed with an explicit `actingSide` scoring helper.
2. **Medium — `huddleBrief.pinchedRoles` (`recommender.ts`):** Missing-data roles (`totalComfort === 0`) or deep lanes could appear as pressured. Filtered to real data with `<= 4` remaining comfort picks and honest `"All enemy lanes deep"` UI state.
3. **Medium — `flexAlerts` (`draftEngine.ts`):** Static role count kept flagging multi-role picks even after single-role teammates claimed their alternate lanes. Replaced with iterative fixed-point elimination.
4. **Low — `compMatchup` (`draftEngine.ts`):** `Math.round(±125 / 250)` produced `1` vs `-0`, breaking Blue/Red mirror symmetry by 1 point. Replaced with symmetric half-away-from-zero rounding.

All 4 fixes—plus keyboard shortcuts (`/`, `1–5`, `Z`, `Esc`), non-colliding attrition filters, clickable Huddle action pills, and frosted toast notifications—were implemented via local `codex exec` and locked down with 4 new regression tests.

### Catch #4 — Slow-Network `<Suspense>` Full-Screen Black Screen & `de-ai-ui` Craft Pass (`5e27a99`, `badadfa`)
While testing live on a throttled connection after shipping our **4-step `de-ai-ui` neutral-dark visual refactor** (`#0B0B0D` / `#141417` / `#1C1C21` charcoal hierarchy, border de-caging, equal 3-column charts with `45°` hatch bars and vertical gradient crosshair, `Plus Jakarta Sans` + `JetBrains Mono` with `tabular-nums`, and purified Title Case headings), clicking **`Macro Scouting`** or **`Inspect Rift Map`** flashed a full-screen `#0B0B0D` black canvas with only a tiny unstyled `<progress>` bar.

Root cause: `main.tsx` wrapped the **entire `<App />`** in `<Suspense>` for the lazy-loaded `ScoutingView` chunk (`434 KB`). We fixed it by scoping `<Suspense>` strictly around `ScoutingView` inside `App.tsx`, adding a `ViewErrorBoundary` retry card, wiring idle + hover prefetch so switching feels instantaneous, adding clear `title` tooltips and `cursor: not-allowed` on locked draft buttons, and shipping 1-click **`Copy Discord Huddle`** and **`Clear zone`** UX controls.

### Final Grand-Prize Sprint (6 High-Impact Upgrades)
A final `codex exec` pass upgraded portraits to **Riot Data Dragon `16.24.1`** (full 2026 champion coverage with eager priority loading & smooth fade-in), added **1-line explainable tactical rationale** on every recommendation, built the live **Champion Intel Hover Strip**, added URL-validated **Shareable Draft Links (`#draft=...`)**, added the **Head-to-Head Matchup History card** (`C9 vs FLY`: 9 complete series with 1-click `Replay Decider`), added a **zero-friction Quick-Start strip**, and refined the printable **Coach Sheet**. All **36/36** automated tests pass with `0` console errors and `0` horizontal overflow across `390px`, `1280×720`, and `1440×900` on Draft, Scouting, and Replay.

## Engineering Workflow & Verification

1. **WebStorm project setup.** Configured WebStorm 2026.3.2 (`.idea/` committed, private workspace files excluded) with four shared npm run configurations (`Dev Server`, `Run Tests`, `Build GRID Aggregates`, and `Production Build`) under `.idea/runConfigurations/`.
2. **Deep GRID ETL extraction (`f56dc7a`).** Parsed all 745 `.jsonl.zst` series sequentially via Node 24 built-in zstd (`badLines: 0`, `skipped: 1`, `failed: 0`, `363 MiB` peak RSS) to extract `<15m` kill coordinates (`12×12` grid), `GD@15` from mid-game `netWorth` snapshots (`900–1020s`), turret plates by lane, river scuttles, Baron Power Plays, `draftActions` priority (`FP1` / `P1 Ban` / `R5`), and per-player resource/vision stats.
3. **Interactive tactical product & motion system (Stage 2).** Built the frosted-glass, spring-motion UI (`cubic-bezier(0.22, 1, 0.36, 1)`, `prefers-reduced-motion` aware) featuring the **Summoner's Rift Tactical Map** (`RiftMap.tsx`), `FP1`/`R5` recommender signals, **5-Role Fearless Attrition Matrix**, **2-Ply Lookahead + `Auto-Fill`**, **Live Comp Telemetry**, and `GD@15` + Strongside archive badges.
4. **Coach-workflow polish (Stage 3).** Added the frosted **Between-Game 5-Min Huddle** brief (`huddleBrief`), **Enemy Flex Ambiguity Radar** (`flexAlerts`), and live **Win-Condition Matchup Meter** (`compMatchup`), plus embedded real **WebStorm 2026.3.2 + JetBrains Air (Codex `GPT-6.3-Astra`)** evidence with the live Vitest suite passing inside the IDE.
5. **End-to-end verification.** Playwright + Microsoft Edge verified live data badges, zero console errors, zero horizontal overflow at `390px` / `1280×720` / `1440×900`, `C9 vs FLY G5 (2–2)` (40 locks), `Huddle Brief`, `Matchup Meter`, `Flex Radar`, attrition filter chip toggle, `Auto-Fill` (20 moves), `RiftMap` + `First Bloods` pill, G1→G2 lock transitions, branch save/restore, Markdown export (`## Comp Telemetry` + `## Early Map & Draft DNA`), and Series Archive replay.

## Visual Proof

| WebStorm 2026.3.2 · JetBrains Air (OpenAI Codex) + `Code Review` Diff & Live Tests (41/41 Passed) | WebStorm 2026.3.2 · JetBrains Air (OpenAI Codex) + TSX + `Code Review` Diff & Git Log (`2fb1513`) |
| --- | --- |
| ![WebStorm 2026.3.2 + JetBrains Air Codex + Run Tests (41/41 Passed)](docs/screenshots/05-webstorm-air-tests.png) | ![WebStorm 2026.3.2 + JetBrains Air Codex + Git Log](docs/screenshots/06-webstorm-air-workspace.png) |

![Interactive Summoner's Rift Tactical Map & Macro Scouting](docs/screenshots/02-macro-scouting.png)

| Fearless Draft War Room (G5 · 40 Locks · Huddle · Matchup Meter) | Series Archive (`GD@15` & Strongside) |
| --- | --- |
| ![Fearless Draft War Room](docs/screenshots/01-fearless-war-room-g5.png) | ![Series Archive](docs/screenshots/03-series-archive.png) |

![Draft Priority DNA & Role Pool Carry Table](docs/screenshots/04-draft-priority-and-carry.png)

## Reproduction Card

- **Live production URL:** https://c9-strata.vercel.app (public HTTP 200, zero auth wall)
- **Repository:** https://github.com/zhuanli0719/c9-strata (`main`, `BAD_TRACKED_COUNT=0`)
- **Full local GRID ETL:** Node 24.22.1 · 745 series · 1,738 games · 45 teams · 156 champions · `363 MiB` peak RSS
- **Committed offline snapshot:** 16 organizations · 182 series · 540 games (`teams.json` 109.5 KB)
- **Automated tests:** Vitest **4/4 files, 41/41 tests passing** (`draftEngine`, `scouting`, `recommender`, `etlParser`)
- **Chronological backtest (`npm run backtest`):** `15,570/15,570` Fearless locks enforced (`0` repeats across `568` multi-game series); `2026+` hold-out (`400` games / `8,000` steps) hits **`36.71%`** Phase-1 Pick Top-5 (`+7.13 pp` vs. baseline) and **`26.07%`** overall (`+5.22 pp`) at **`0.685 ms`** median latency
- **Production build & CI:** `tsc --noEmit && vite build` — 0 errors, 0 chunk warnings · GitHub Actions + token-gated **JetBrains Qodana** (`qodana.yaml`, `.github/workflows/ci.yml`)
- **IDE & toolchain:** WebStorm 2026.3.2 + **JetBrains Air** (Codex `GPT-6.3-Astra`) with `.idea/runConfigurations/*.xml`, plus Playwright + Microsoft Edge for end-to-end smoke checks and 1440p visual verification

# C9 Strata · Best AI-Driven Workflow Story ($1,000 Bonus)

## Two Real Data Bugs That a Green Build Missed

### Catch #1 — Silent Role-Order Corruption
The brief called for a role-by-role Fearless warning. A sample GRID result listed five players in familiar lane order, but the event schema did not actually promise that order. Our first build compiled cleanly with zero errors—yet silently placed Vulcan in Top and Blaber in Mid. Real player names, completely wrong coaching advice.

We caught it by cross-checking roster samples against the full aggregation, replaced array positions with a player-by-club plurality vote across champion role priors, and locked it down with a Cloud9 regression test covering all five starters (`Thanatos`, `Blaber`, `Loki`, `Zven`, `Vulcan`).

### Catch #2 — PvE-Inflated `damagePercentage` in Stage 1 ETL
When we added pro carry metrics (`DMG%`, `GOLD%`, `KP%`, `Vis/m`), our very first sanity check on real Cloud9 Kia series `2953533` printed something suspicious: **Blaber (Lee Sin) showed `36.6%` damage while Zven (Corki) showed `21.0%`**. Inspecting the raw `series-ended-game` payload revealed `damageDealtTargets: []`—meaning GRID's `damagePercentage` in this feed includes **PvE/objective/minion damage**, heavily inflating junglers over laners.

Instead of mislabeling it as champion `DMG%` and misleading coaches, we:
1. Labeled the column honestly as **`TOT DMG%*`** with an explanatory tooltip and footnote.
2. Ranked **`CARRY`** strictly by **`GOLD%` + `KP%`** across carry lanes (`Top` / `Mid` / `Bot`).
3. Added regression assertions verifying `depth(c9, data)` flags **exactly one** Primary Carry.

## Engineering Workflow & Verification

1. **WebStorm project setup.** Configured WebStorm 2026.3.2 (`.idea/` committed, private workspace files excluded) with four shared npm run configurations (`Dev Server`, `Run Tests`, `Build GRID Aggregates`, and `Production Build`) under `.idea/runConfigurations/`.
2. **Deep GRID ETL extraction (`f56dc7a`).** Parsed all 745 `.jsonl.zst` series sequentially via Node 24 built-in zstd (`badLines: 0`, `skipped: 1`, `failed: 0`, `363 MiB` peak RSS) to extract `<15m` kill coordinates (`12×12` grid), `GD@15` from mid-game `netWorth` snapshots (`900–1020s`), turret plates by lane, river scuttles, Baron Power Plays, `draftActions` priority (`FP1` / `P1 Ban` / `R5`), and per-player resource/vision stats.
3. **Interactive tactical product & motion system (Stage 2).** Built the frosted-glass, spring-motion UI (`cubic-bezier(0.22, 1, 0.36, 1)`, `prefers-reduced-motion` aware) featuring the **Summoner's Rift Tactical Map** (`RiftMap.tsx`), `FP1`/`R5` recommender signals, **5-Role Fearless Attrition Matrix**, **2-Ply Lookahead + `Auto-Fill`**, **Live Comp Telemetry**, and `GD@15` + Strongside archive badges.
4. **Coach-workflow polish (Stage 3).** Added the frosted **Between-Game 5-Min Huddle** brief (`huddleBrief`), **Enemy Flex Ambiguity Radar** (`flexAlerts`), and live **Win-Condition Matchup Meter** (`compMatchup`), plus embedded real **WebStorm 2026.3.2 + JetBrains Air (Codex `GPT-6.3-Astra`)** evidence with the live Vitest suite passing inside the IDE.
5. **End-to-end verification.** Playwright + Microsoft Edge verified live data badges, zero console errors, zero horizontal overflow at `390px` / `1280×720` / `1440×900`, `C9 vs FLY G5 (2–2)` (40 locks), `Huddle Brief`, `Matchup Meter`, `Flex Radar`, attrition filter chip toggle, `Auto-Fill` (20 moves), `RiftMap` + `First Bloods` pill, G1→G2 lock transitions, branch save/restore, Markdown export (`## Comp Telemetry` + `## Early Map & Draft DNA`), and Series Archive replay.

## Visual Proof

![WebStorm 2026.3.2 + JetBrains Air (Codex) + Passing Vitest Runner](docs/screenshots/05-webstorm-air-tests.jpg)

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
- **Automated tests:** Vitest **4/4 files, 30/30 tests passing** (`draftEngine`, `scouting`, `recommender`, `etlParser`)
- **Production build:** `tsc --noEmit && vite build` — 0 errors, 0 chunk warnings
- **IDE & toolchain:** WebStorm 2026.3.2 + **JetBrains Air** (Codex `GPT-6.3-Astra`) with `.idea/runConfigurations/*.xml`, plus Playwright + Microsoft Edge for end-to-end smoke checks and 1440p visual verification

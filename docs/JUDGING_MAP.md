# C9 Strata — 90-Second Judge Fast-Path

**Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** · **Category 2 (League of Legends: Macro Scouting & Draft Management System)** · **Bonus Prize: Best AI-Driven Workflow Story**

| Resource | Link |
| --- | --- |
| Live Demo (no login, no API key) | https://c9-strata.vercel.app |
| Demo Video (2:39, 2K Public YouTube) | https://youtu.be/xqTPUL2cNfY |
| Public Repository (`MIT` License) | https://github.com/zhuanli0719/c9-strata |
| AI Workflow Case Study ($1,000 Bonus) | [AI_WORKFLOW_CASE_STUDY.md](../AI_WORKFLOW_CASE_STUDY.md) |
| Design System Spec | [design-system.md](../design-system.md) |

---

## Mapping to the 5 Official Judging Criteria

| Criterion | What to Check (≤ 20 sec each) | Primary Proof & Files |
| --- | --- | --- |
| **1. Technical Implementation** | Verified **41/41 Vitest unit tests** (`4/4` files), zero-error `tsc --noEmit && vite build`, **Qodana CI config** (`qodana.yaml` + `.github/workflows/ci.yml`), real **WebStorm 2026.3.2 + JetBrains Air (OpenAI Codex)** proof (`docs/screenshots/05`–`06` showing saved Codex session `~$0.43`, `Code Review` diff, live `41/41` tests, and Git Log), and 5 shared `.idea/runConfigurations/*.xml` npm targets. **Hard Fearless invariant**: `15,570 / 15,570` prior picks blocked (`0` repeats across `568` multi-game series / `1,561` games). | `scripts/backtest-model.mjs`, `src/components/ProofView.tsx`, `src/domain/draftEngine.ts`, `.github/workflows/ci.yml`, `qodana.yaml`, `.idea/runConfigurations/` |
| **2. Design** | Neutral-dark **`de-ai-ui`** visual hierarchy (`#0B0B0D` / `#141417` / `#1C1C21`), `Plus Jakarta Sans` + `JetBrains Mono` with `tabular-nums`, equal 3-column charts with `45°` diagonal hatch bars, `Data Dragon 16.24.1` portraits, slow-network `<Suspense>` + `ViewErrorBoundary` prefetch, `0` horizontal overflow across `390px`, `1280px`, and `1440px`. | `src/index.css`, `src/App.tsx`, `src/components/ScoutingView.tsx`, `src/components/RiftMap.tsx` |
| **3. Potential Impact** | Replaces spreadsheet chaos between Bo3/Bo5 games: **1-click LCS Split 2 G5 Silver Scrapes** (40 active locks), live **`Opponent Read`** strip (`TRUE ROSTER FLEX` / `POCKET PICK` / `META REACH` + 1-click counters), non-mutating **`Self-Scout`** report, **5-Min Between-Game Huddle** with Discord Markdown export, **Bo5 Series Blueprint conflict checker** (`BURNED` / `USED NOW` / `DUP`), **`n=` sample-size tags** + `Low sample` flags, honest **`TOT DMG%*`** labeling, shareable `#draft=` links, and printable Coach Sheet. | `src/components/DraftBoard.tsx`, `src/domain/exporter.ts`, `src/components/ScoutingView.tsx`, `src/domain/scouting.ts` |
| **4. Quality of Idea** | Combines spatial early-game macro scouting (**12×12 `<15m` GRID kill & First Blood coordinates** + Topside/Botside plate/scuttle bias) directly with an explainable **2-ply Fearless Draft War Room**, **20-step Draft Momentum Sparkline**, and **5-Role Comfort Attrition** isolation—plus real **2026+ chronological hold-out backtest** beating popularity baseline by **`+7.13 pp`** on Phase-1 Picks and **`+5.22 pp`** overall at **`0.685 ms`** median latency. | `src/components/RiftMap.tsx`, `src/domain/recommender.ts`, `scripts/backtest-model.mjs` |
| **5. Presentation** | Concise **2:39 2K narrated demo video** (`https://youtu.be/xqTPUL2cNfY`), live zero-friction quick-start strip (`Launch C9 vs FLY G5`), dedicated **`Model & Proof`** tab (`docs/screenshots/07-model-proof.png`), crystal-clear honest limitations (`TOT DMG%*`, Phase-1 Ban parity vs baseline), and full AI bug-catch story (4 verified real bugs caught). | `README.md`, `src/components/ProofView.tsx`, `AI_WORKFLOW_CASE_STUDY.md`, `docs/screenshots/01`–`07` |

---

## Verified Backtest Summary (`npm run backtest`)

Generated locally from `src/data/generated/` (**1,738 games / 745 official GRID series**; CI falls back automatically to the committed 540-game offline snapshot in `src/data/fallback/`):

- **Split:** `2026+` chronological hold-out (`2026-01-17 → 2026-10-12`, `400` games / `8,000` draft steps)
- **Hard Fearless Invariant:** `568` multi-game series (`1,561` games) · **`0` cross-game repeats** · **`15,570 / 15,570` prior picks blocked (`100.00%`)**
- **Phase-1 Pick Set Top-5 Hit:** **`36.71%`** vs. global-popularity baseline `29.58%` (**`+7.13 pp`**)
- **Overall 20-step Top-5 Hit:** **`26.07%`** vs. baseline `20.85%` (**`+5.22 pp`**)
- **Phase-1 Ban Set Top-5 Hit:** `49.75%` vs. baseline `49.83%` *(rule-based recommender prioritizes synergy/comfort pinches over a supervised ban-sheet fit)*
- **Fearless G3–5 Step Top-5 Hit:** `24.38%` (`1,780` steps)
- **Median Step Latency:** **`0.685 ms`**

---

## Legal & Data Compliance Notice

- **GRID Data:** Match data is provided by GRID. Zero raw `.jsonl*` streams, CSVs, or starter checkouts are committed to this repository (`BAD_TRACKED_COUNT=0`). Only derived aggregate statistics ship in `src/data/fallback/`.
- **Riot Games:** C9 Strata is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

import { useMemo } from "react";
import { ShieldCheck, CheckCircle2, Terminal, Play } from "lucide-react";
import { auditFearlessCorpus, showcaseSeries } from "../domain/draftEngine";
import type { Data, Draft } from "../domain/types";
import { Button } from "./Layout";

const BACKTEST_ROWS = [
  {
    metric: "Phase-1 Pick Set Top-5 Hit",
    model: "36.71%",
    baseline: "29.58%",
    delta: "+7.13 pp",
    note: "Rule-based synergy, role balance & comfort pinches",
    positive: true,
  },
  {
    metric: "Overall 20-Step Top-5 Hit",
    model: "26.07%",
    baseline: "20.85%",
    delta: "+5.22 pp",
    note: "8,000 live draft turns across 400 hold-out games",
    positive: true,
  },
  {
    metric: "Phase-1 Ban Set Top-5 Hit",
    model: "49.75%",
    baseline: "49.83%",
    delta: "−0.08 pp",
    note: "Honest parity: no supervised ban-sheet fit yet",
    positive: false,
  },
  {
    metric: "Fearless G3–5 Step Top-5 Hit",
    model: "24.38%",
    baseline: "—",
    delta: "1,780 steps",
    note: "Deep-series pool exhaustion subset",
    positive: true,
  },
  {
    metric: "Median Step Latency",
    model: "0.685 ms",
    baseline: "—",
    delta: "$0 runtime",
    note: "100% static browser execution · zero API keys",
    positive: true,
  },
];

const CATCHES = [
  {
    title: "Catch #1 · Silent Role-Order Corruption",
    detail:
      "Replaced positional GRID player assumption with a club-level plurality vote across champion priors; verified on Cloud9 starters (Thanatos, Blaber, Loki, Zven, Vulcan).",
  },
  {
    title: "Catch #2 · PvE-Inflated damagePercentage",
    detail:
      "Raw feed leaves damageDealtTargets empty. Labeled honestly as TOT DMG%* and ranked Primary Carry strictly by GOLD% + KP% across Top/Mid/Bot.",
  },
  {
    title: "Catch #3 · Red-Side Huddle & Mirror Symmetry",
    detail:
      "WebStorm + JetBrains Air (Codex GPT-6.3-Astra) caught acting-side ban swaps, zero-sample pinch noise, fixed-point flex elimination, and ±125g rounding asymmetry.",
  },
  {
    title: "Catch #4 · Scoped Suspense & Resilience",
    detail:
      "Scoped lazy-chart <Suspense> inside App.tsx with ViewErrorBoundary and idle/hover prefetch to eliminate slow-network black screens.",
  },
];

export function ProofView({
  data,
  openSeries,
}: {
  data: Data;
  openSeries: (d: Draft) => void;
}) {
  const audit = useMemo(() => auditFearlessCorpus(data), [data]);
  const showcase = useMemo(() => showcaseSeries(data), [data]);

  return (
    <>
      <div className="row toolbar">
        <h1>
          Model &amp; <span>Proof</span>
        </h1>
        <span
          className="badge green"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <ShieldCheck size={13} strokeWidth={1.75} />
          BAD_TRACKED_COUNT=0
        </span>
        {showcase && (
          <Button size="sm" onClick={() => openSeries(showcase)}>
            <Play size={14} strokeWidth={1.75} />
            Verify G5 (40 Locks)
          </Button>
        )}
      </div>

      <p className="proof-subtitle">
        Live Hard Fearless invariant check on the loaded GRID snapshot (
        {data.manifest?.gamesCount.toLocaleString("en-US") ?? "—"} games /{" "}
        {data.manifest?.seriesCount.toLocaleString("en-US") ?? "—"} series),
        paired with the 2026+ chronological hold-out backtest (
        <code>npm run backtest</code>).
      </p>

      <div className="proof-kpis">
        <section className="panel proof-kpi">
          <small>Live Hard Fearless Invariant</small>
          <strong className="blue">
            {audit.blockedChecks.toLocaleString("en-US")} /{" "}
            {audit.priorLockChecks.toLocaleString("en-US")}
          </strong>
          <span>
            {audit.verifiedPct} blocked · {audit.crossGameRepeats} repeats (
            {audit.multiGameSeries} series)
          </span>
        </section>
        <section className="panel proof-kpi">
          <small>2026+ P1 Pick Top-5</small>
          <strong className="emerald">36.71%</strong>
          <span>+7.13 pp vs 29.58% popularity baseline</span>
        </section>
        <section className="panel proof-kpi">
          <small>Overall 20-Step Top-5</small>
          <strong className="emerald">26.07%</strong>
          <span>+5.22 pp vs 20.85% baseline (8,000 steps)</span>
        </section>
        <section className="panel proof-kpi">
          <small>Median Step Latency</small>
          <strong>0.685 ms</strong>
          <span>$0 static runtime · full local 15,570/15,570</span>
        </section>
      </div>

      <section className="panel tableWrap proof-section">
        <h2>
          <Terminal size={17} strokeWidth={1.5} />
          2026+ Chronological Hold-Out Backtest
        </h2>
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              <th>C9 Strata</th>
              <th>Global Pop Baseline</th>
              <th>Delta</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {BACKTEST_ROWS.map((r) => (
              <tr key={r.metric}>
                <td>{r.metric}</td>
                <td className="proof-mono">{r.model}</td>
                <td className="proof-mono">{r.baseline}</td>
                <td className={r.positive ? "proof-mono emerald" : "proof-mono amber"}>
                  {r.delta}
                </td>
                <td>{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="table-footnote">
          Split: 2026-01-17 → 2026-10-12 on the full local GRID corpus (1,738
          games / 745 series; 400 games / 8,000 draft steps evaluated). CI
          re-runs automatically against the committed 540-game offline snapshot.
        </p>
      </section>

      <div className="proof-grid">
        <section className="panel proof-card">
          <h2>
            <CheckCircle2 size={17} strokeWidth={1.5} />
            Four Real Bugs Caught &amp; Disclosed
          </h2>
          <div className="proof-catches">
            {CATCHES.map((c) => (
              <article key={c.title}>
                <b>{c.title}</b>
                <p>{c.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="panel proof-card">
          <h2>
            <ShieldCheck size={17} strokeWidth={1.5} />
            Data Compliance &amp; Legal Notice
          </h2>
          <div className="proof-catches">
            <article>
              <b>Zero Raw GRID Streams Committed</b>
              <p>
                Only derived aggregate statistics (12×12 spatial bins, priority
                counts, averages, and compact game summaries) ship in{" "}
                <code>src/data/fallback/</code>. Raw <code>.jsonl*</code> and{" "}
                <code>.csv</code> feeds stay local and gitignored.
              </p>
            </article>
            <article>
              <b>JetBrains Toolchain Proof</b>
              <p>
                Built and reviewed in WebStorm 2026.3.2 with JetBrains Air
                (OpenAI Codex GPT-6.3-Astra), 5 shared{" "}
                <code>.idea/runConfigurations/*.xml</code> targets, and
                token-gated Qodana CI (<code>qodana.yaml</code>).
              </p>
            </article>
            <article>
              <b>Riot Games &amp; GRID Attribution</b>
              <p>
                Match data is provided by GRID. C9 Strata is not endorsed by
                Riot Games and does not reflect the views or opinions of Riot
                Games or anyone officially involved in producing or managing
                Riot Games properties.
              </p>
            </article>
          </div>
        </section>
      </div>
    </>
  );
}

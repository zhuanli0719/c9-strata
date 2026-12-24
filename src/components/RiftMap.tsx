import { useState } from "react";
import { Compass } from "lucide-react";
import type { EarlyMapBin, Team } from "../domain/types";
import { zoneLabel } from "../domain/scouting";

type ViewMode = "compare" | "ours" | "enemy";
type Metric = "kills" | "fb";

function binVal(b: EarlyMapBin | undefined, metric: Metric) {
  if (!b) return 0;
  return metric === "fb" ? b.fb : b.kills;
}

export function RiftMap({ ours, enemy }: { ours: Team; enemy: Team }) {
  const [mode, setMode] = useState<ViewMode>("compare");
  const [metric, setMetric] = useState<Metric>("kills");
  const [selected, setSelected] = useState<{ gx: number; gy: number } | null>(
    null,
  );

  const oursMap = new Map(
    (ours.earlyMap ?? []).map((b) => [`${b.gx},${b.gy}`, b]),
  );
  const enemyMap = new Map(
    (enemy.earlyMap ?? []).map((b) => [`${b.gx},${b.gy}`, b]),
  );
  const keys = new Set([
    ...(mode === "enemy" ? [] : [...oursMap.keys()]),
    ...(mode === "ours" ? [] : [...enemyMap.keys()]),
  ]);

  const maxVal = Math.max(
    1,
    ...[...keys].flatMap((k) => [
      mode === "enemy" ? 0 : binVal(oursMap.get(k), metric),
      mode === "ours" ? 0 : binVal(enemyMap.get(k), metric),
    ]),
  );

  const hotOurs = (ours.earlyMap ?? [])
    .slice()
    .sort((a, b) => (metric === "fb" ? b.fb - a.fb : b.kills - a.kills))[0];
  const hotEnemy = (enemy.earlyMap ?? [])
    .slice()
    .sort((a, b) => (metric === "fb" ? b.fb - a.fb : b.kills - a.kills))[0];

  const activeKey = selected ? `${selected.gx},${selected.gy}` : null;
  const activeOurs = activeKey ? oursMap.get(activeKey) : hotOurs;
  const activeEnemy = activeKey ? enemyMap.get(activeKey) : hotEnemy;
  const focusBin = selected ?? hotEnemy ?? hotOurs;

  const sideTakeaway = (t: Team) => {
    const b = t.sideBias;
    if (!b) return "No early lane telemetry";
    if (b.topsidePct >= 52)
      return `${t.shortName} leans Topside · ${b.topScuttlePct}% Top Scuttle`;
    if (b.topsidePct <= 48)
      return `${t.shortName} leans Botside · ${b.botScuttlePct}% Bot Scuttle`;
    return `${t.shortName} plays balanced (${b.topsidePct}% Top / ${100 - b.topsidePct}% Bot)`;
  };

  return (
    <section className="panel rift-panel">
      <div className="row rift-header">
        <h2>
          <Compass />
          Early Tactical Map <small>&lt;15 min · GRID coords</small>
        </h2>
        <div className="segmented" role="group" aria-label="Map team filter">
          {(
            [
              ["compare", "Compare"],
              ["ours", ours.shortName],
              ["enemy", enemy.shortName],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={mode === id ? "seg-on" : ""}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Map event filter">
          {(
            [
              ["kills", "All <15m"],
              ["fb", "First Bloods"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={metric === id ? "seg-on" : ""}
              onClick={() => setMetric(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rift-layout">
        <div className="rift-map-wrap">
          <svg
            viewBox="0 0 360 360"
            className="rift-svg"
            role="img"
            aria-label="Summoner's Rift early kill heatmap"
          >
            <defs>
              <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.08" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.08" />
              </linearGradient>
              <radialGradient id="blueBase" cx="0%" cy="100%" r="45%">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="redBase" cx="100%" cy="0%" r="45%">
                <stop offset="0%" stopColor="#f87171" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#f87171" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect x="0" y="0" width="360" height="360" fill="#101013" rx="10" />
            <rect
              x="0"
              y="0"
              width="360"
              height="360"
              fill="url(#blueBase)"
              rx="10"
            />
            <rect
              x="0"
              y="0"
              width="360"
              height="360"
              fill="url(#redBase)"
              rx="10"
            />

            {/* Subtle 12x12 architectural grid */}
            {Array.from({ length: 11 }, (_, i) => {
              const pos = (i + 1) * 30;
              return (
                <g key={i} stroke="rgba(255,255,255,0.045)" strokeWidth="1">
                  <line x1={pos} y1="0" x2={pos} y2="360" />
                  <line x1="0" y1={pos} x2="360" y2={pos} />
                </g>
              );
            })}

            {/* River band */}
            <polygon
              points="46,0 92,0 360,268 360,314 314,360 268,360 0,92 0,46"
              fill="url(#riverGrad)"
              opacity="0.7"
            />
            <line
              x1="60"
              y1="60"
              x2="300"
              y2="300"
              stroke="rgba(56,189,248,0.08)"
              strokeWidth="2"
              strokeDasharray="4 6"
            />

            {/* Lane guide traces */}
            <g
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 38 308 L 38 38 L 308 38" />
              <path d="M 48 312 L 312 48" />
              <path d="M 52 322 L 322 52 L 322 322 Z" opacity="0" />
              <path d="M 52 322 L 322 322 L 322 52" />
            </g>

            {/* Nexus corner arcs */}
            <circle
              cx="30"
              cy="330"
              r="36"
              fill="none"
              stroke="rgba(96,165,250,0.35)"
              strokeWidth="1.5"
            />
            <circle
              cx="330"
              cy="30"
              r="36"
              fill="none"
              stroke="rgba(248,113,113,0.35)"
              strokeWidth="1.5"
            />

            {/* Subtle landmarks */}
            <g className="rift-labels">
              <text x="20" y="24">
                TOP
              </text>
              <text x="180" y="184" textAnchor="middle">
                MID
              </text>
              <text x="336" y="346" textAnchor="end">
                BOT
              </text>
              <text x="116" y="102">
                BARON
              </text>
              <text x="242" y="264" textAnchor="middle">
                DRAGON
              </text>
              <text x="20" y="348" fill="rgba(96,165,250,0.65)">
                BLUE
              </text>
              <text
                x="338"
                y="22"
                textAnchor="end"
                fill="rgba(248,113,113,0.65)"
              >
                RED
              </text>
            </g>

            {/* Spatial kill bins (Y flipped so (0,0) = Blue base bottom-left) */}
            {[...keys].map((k) => {
              const [gx, gy] = k.split(",").map(Number);
              const cx = (gx + 0.5) * 30;
              const cy = 360 - (gy + 0.5) * 30;
              const bO = mode === "enemy" ? undefined : oursMap.get(k);
              const bE = mode === "ours" ? undefined : enemyMap.get(k);
              const vO = binVal(bO, metric);
              const vE = binVal(bE, metric);
              const both = vO > 0 && vE > 0 && mode === "compare";
              const isSel = selected?.gx === gx && selected?.gy === gy;
              return (
                <g
                  key={k}
                  className="rift-bin"
                  onMouseEnter={() => setSelected({ gx, gy })}
                  onClick={() => setSelected(isSel ? null : { gx, gy })}
                >
                  {vO > 0 && (
                    <g>
                      <circle
                        cx={both ? cx - 4 : cx}
                        cy={cy}
                        r={5 + (vO / maxVal) * 14}
                        fill="#60a5fa"
                        fillOpacity={0.18 + (vO / maxVal) * 0.25}
                      />
                      <circle
                        cx={both ? cx - 4 : cx}
                        cy={cy}
                        r={2.8 + (vO / maxVal) * 5.2}
                        fill="#60a5fa"
                        stroke={isSel ? "#f4f4f6" : "#101013"}
                        strokeWidth={isSel ? 1.8 : 1}
                      />
                    </g>
                  )}
                  {vE > 0 && (
                    <g>
                      <circle
                        cx={both ? cx + 4 : cx}
                        cy={cy}
                        r={5 + (vE / maxVal) * 14}
                        fill="#f87171"
                        fillOpacity={0.18 + (vE / maxVal) * 0.25}
                      />
                      <circle
                        cx={both ? cx + 4 : cx}
                        cy={cy}
                        r={2.8 + (vE / maxVal) * 5.2}
                        fill="#f87171"
                        stroke={isSel ? "#f4f4f6" : "#101013"}
                        strokeWidth={isSel ? 1.8 : 1}
                      />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="rift-hud">
            <div className="row rift-hud-head">
              <b>
                {focusBin
                  ? `${zoneLabel(focusBin.gx, focusBin.gy)} (${selected ? "selected" : "hotspot"})`
                  : "No early skirmish bins"}
              </b>
              {selected && (
                <button
                  type="button"
                  className="rift-clear"
                  onClick={() => setSelected(null)}
                >
                  Clear zone
                </button>
              )}
            </div>
            <div className="row rift-hud-stats">
              <span className="blue">
                <span className="dot" aria-hidden="true" /> {ours.shortName}:{" "}
                {activeOurs?.kills ?? 0} kills · {activeOurs?.fb ?? 0} FB
              </span>
              <span className="red">
                <span className="dot" aria-hidden="true" /> {enemy.shortName}:{" "}
                {activeEnemy?.kills ?? 0} kills · {activeEnemy?.fb ?? 0} FB
              </span>
            </div>
          </div>
        </div>

        <div className="bias-panel">
          <h3>Lane Bias &amp; River Control</h3>
          {[
            { t: ours, cls: "blue" },
            { t: enemy, cls: "red" },
          ].map(({ t, cls }) => {
            const b = t.sideBias;
            const topPct = b?.topsidePct ?? 50;
            const botPct = 100 - topPct;
            return (
              <div className={"bias-card " + cls} key={t.id}>
                <div className="row bias-head">
                  <b>{t.name}</b>
                  <small>
                    Top {topPct}% / Bot {botPct}%
                  </small>
                </div>
                <div className="bias-track">
                  <span className="bias-fill" style={{ width: topPct + "%" }} />
                </div>
                <div className="bias-metrics">
                  <div>
                    <small>Plates / g (T·M·B)</small>
                    <strong>
                      {b
                        ? `${b.topPlates} · ${b.midPlates} · ${b.botPlates}`
                        : "—"}
                    </strong>
                  </div>
                  <div>
                    <small>Scuttle % (T / B)</small>
                    <strong>
                      {b ? `${b.topScuttlePct}% / ${b.botScuttlePct}%` : "—"}
                    </strong>
                  </div>
                </div>
                <p className="bias-note">{sideTakeaway(t)}</p>
              </div>
            );
          })}
          <p className="rift-caption">
            Coordinates aggregate official GRID &lt;15m kill positions into a
            12×12 tactical grid (Blue base bottom-left, Red base top-right).
          </p>
        </div>
      </div>
    </section>
  );
}

import { useState } from "react";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Rectangle,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { ArrowLeftRight, Crown, ScanEye, ListOrdered } from "lucide-react";
import {
  headToHead,
  depth,
  brief,
  metrics,
  rate,
  formatGold,
  pct,
  selfScout,
} from "../domain/scouting";
import { sides, type Team, type Data, type Draft } from "../domain/types";
import { branch } from "../domain/draftEngine";
import { Button } from "./Layout";
import { Avatar } from "./ChampionAvatar";
import { RiftMap } from "./RiftMap";
const colors = ["#60A5FA", "#F87171"];

function ChartTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string | number;
  payload?: readonly {
    name?: string | number;
    value?: unknown;
    dataKey?: unknown;
    payload?: { label?: string };
  }[];
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {payload[0].payload?.label ?? label}
      {payload.map(({ name, value, dataKey }) => (
        <div key={String(dataKey)} className="chart-tooltip-row">
          <span
            className="dot"
            aria-hidden="true"
            style={{ color: colors[dataKey === "blue" ? 0 : 1] }}
          />
          {name}
          <strong className="chart-tooltip-val">
            {Math.round(Number(value))}%
          </strong>
        </div>
      ))}
    </div>
  );
}

export function ScoutingView({
  data,
  pair,
  pick,
  openSeries,
}: {
  data: Data;
  pair: string[];
  openSeries?: (d: Draft) => void;
  pick: (v: string[]) => void;
}) {
  const teams = pair.map((id) => data.teams.find((t) => t.id === id)!);
  const [a, b] = teams;
  const [showSelfScout, setShowSelfScout] = useState(false);
  const h2h = headToHead(a, b, data);
  const selfTells = showSelfScout ? selfScout(a, data) : [];

  const values = (label: string, fn: (t: Team) => number) => ({
    label,
    blue: fn(a),
    red: fn(b),
  });
  const objectives = [
    values("Blood", (t) => t.firstBloodPct),
    values("Tower", (t) => t.firstTowerPct),
    values("Dragon", (t) => t.firstDragonPct),
    values("Grubs", (t) => t.firstVoidgrubPct),
    values("Herald", (t) => t.firstHeraldPct),
    values("Baron", (t) => t.firstBaronPct),
    values("Conversion", (t) => t.baronConversionPct),
  ];
  const axes = (
    <>
      <CartesianGrid
        vertical={false}
        stroke="rgba(255,255,255,0.05)"
        strokeDasharray="3 3"
      />
      <XAxis dataKey="label" />
      <YAxis domain={[0, 100]} width={34} />
    </>
  );

  return (
    <>
      <div className="row toolbar">
        <h1>
          Macro <span>Scouting</span>
        </h1>
        {pair.map((id, i) => (
          <label key={i} className={sides[i] + " team-pick"}>
            <span>{i ? "Opponent" : "Our team"}</span>
            <select
              value={id}
              onChange={(e) =>
                pick(pair.map((x, j) => (j === i ? e.target.value : x)))
              }
            >
              {data.teams
                .filter((t) => t.id !== pair[1 - i])
                .map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </label>
        ))}
        <button aria-label="Swap teams" onClick={() => pick([b.id, a.id])}>
          <ArrowLeftRight />
        </button>
        <Button
          size="sm"
          variant={showSelfScout ? "default" : "outline"}
          aria-pressed={showSelfScout}
          onClick={() => setShowSelfScout((v) => !v)}
        >
          Self-Scout ({a.shortName})
        </Button>
      </div>
      {showSelfScout && (
        <section className="panel self-scout-panel" aria-label="Self-scout report">
          <div className="row self-scout-head">
            <b>Opponent View on {a.name}</b>
            <span className="sample-tag">Non-mutating · n={a.games}g</span>
          </div>
          <div className="self-scout-grid">
            {selfTells.map((tell) => (
              <article key={tell.tag} className="self-scout-card">
                <div className="row self-scout-card-head">
                  <small>{tell.tag}</small>
                  <span className="sample-tag">{tell.sample}</span>
                </div>
                <strong>{tell.headline}</strong>
                <span>{tell.detail}</span>
              </article>
            ))}
          </div>
        </section>
      )}
      <div className="kpis">
        {teams.map((t, i) => {
          const m = metrics(t, data);
          return (
            <section key={i} className={"panel " + sides[i]}>
              <b className="kpi-team-title">
                {t.name}
                <span className="sample-tag">n={t.games}g</span>
                {t.games < 15 && (
                  <span className="sample-tag warn">Low sample</span>
                )}
              </b>
              {[
                ["Series WR", m.count ? m.series + "%" : "—"],
                ["GD@15", formatGold(t.avgGoldDiff15 ?? 0)],
                ["Baron PP", formatGold(t.avgBaronPowerPlay ?? 0)],
                ["Blue − Red", m.delta + " pp"],
                ["Vis / min", (t.avgVisionPerMin ?? 0).toFixed(1)],
                ["Readiness", m.readiness + "/100"],
              ].map(([l, v]) => (
                <div key={l}>
                  <small>{l}</small>
                  <strong>{v}</strong>
                </div>
              ))}
            </section>
          );
        })}
      </div>
      <section className="panel h2h-panel" aria-label="Head-to-head history">
        <div className="h2h-stats">
          <div>
            <small>
              Series H2H{" "}
              <span className="sample-tag">({h2h.seriesCount} series)</span>
            </small>
            <strong>
              <span className="blue">
                {a.shortName} {h2h.ourSeriesWins}
              </span>{" "}
              –{" "}
              <span className="red">
                {h2h.enemySeriesWins} {b.shortName}
              </span>
            </strong>
          </div>
          <div>
            <small>Game H2H</small>
            <strong>
              {h2h.ourGameWins} – {h2h.enemyGameWins}
            </strong>
          </div>
          <div>
            <small>Avg H2H GD@15</small>
            <strong>
              {h2h.avgGd15 == null ? "—" : formatGold(h2h.avgGd15)}
            </strong>
          </div>
        </div>
        <div>
          {!h2h.seriesCount && (
            <p>No complete series for this matchup. Select another opponent.</p>
          )}
          {h2h.recent.map((s) => (
            <div className="h2h-clash" key={s.seriesId}>
              <time>{s.date.slice(0, 10)}</time>
              <b>{s.format}</b>
              <strong>
                {s.blueTeamId === a.id ? a.shortName : b.shortName} {s.score}{" "}
                {s.redTeamId === b.id ? b.shortName : a.shortName}
              </strong>
              <span>{s.tournament}</span>
              {openSeries && s.games.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    openSeries(branch(s, s.games.length - 1, a.id))
                  }
                >
                  Replay Decider
                </Button>
              )}
            </div>
          ))}
        </div>
      </section>
      <RiftMap ours={a} enemy={b} />
      <div className="charts">
        {[
          <RadarChart data={objectives} outerRadius="68%">
            <PolarGrid stroke="rgba(255,255,255,0.07)" />
            <PolarAngleAxis dataKey="label" />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            {sides.map((s, i) => (
              <Radar
                key={s}
                isAnimationActive={false}
                name={teams[i].name}
                dataKey={s}
                fill={colors[i]}
                fillOpacity={0.14}
                stroke={colors[i]}
                strokeWidth={1.5}
              />
            ))}
            <Tooltip content={<ChartTooltip />} cursor={false} />
          </RadarChart>,
          <AreaChart
            data={(["early", "mid", "late"] as const).map((k) =>
              values(
                k.charAt(0).toUpperCase() + k.slice(1),
                (t) => t.tempoCurve[k],
              ),
            )}
          >
            <defs>
              {["areaBlue", "areaRed"].map((id, i) => (
                <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors[i]} stopOpacity={0.16} />
                  <stop offset="100%" stopColor={colors[i]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            {axes}
            {sides.map((s, i) => (
              <Area
                key={s}
                isAnimationActive={false}
                name={teams[i].name}
                type="monotone"
                dataKey={s}
                strokeWidth={1.75}
                fillOpacity={1}
                dot={false}
                activeDot={{ r: 3.5, strokeWidth: 1.5, stroke: "#141417" }}
                fill={i === 0 ? "url(#areaBlue)" : "url(#areaRed)"}
                stroke={colors[i]}
              />
            ))}
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: "rgba(255,255,255,0.14)", strokeWidth: 1 }}
            />
          </AreaChart>,
          <BarChart
            data={sides.map((k) =>
              values(k === "blue" ? "Blue Side" : "Red Side", (t) =>
                rate(t, k),
              ),
            )}
          >
            <defs>
              <pattern
                id="diagHatch"
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeOpacity="0.045"
                />
              </pattern>
            </defs>
            {axes}
            {sides.map((s, i) => (
              <Bar
                key={s}
                isAnimationActive={false}
                name={teams[i].name}
                dataKey={s}
                radius={[4, 4, 0, 0]}
                maxBarSize={22}
                background={
                  <Rectangle fill="url(#diagHatch)" radius={[4, 4, 0, 0]} />
                }
                fill={colors[i]}
              />
            ))}
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
            />
          </BarChart>,
        ].map((chart, i) => (
          <section key={i} className="panel">
            <h2>
              {["Objective Control", "Tempo Share", "Side Win Rate"][i]}
              <span className="chart-legend">
                {teams.map((team, index) => (
                  <span key={team.id} style={{ color: colors[index] }}>
                    <span className="dot" aria-hidden="true" />
                    {team.shortName}
                  </span>
                ))}
              </span>
            </h2>
            <ResponsiveContainer width="100%" height={225}>
              {chart}
            </ResponsiveContainer>
          </section>
        ))}
      </div>
      <section className="panel brief">
        <h2>
          <ScanEye />
          Match Brief
        </h2>
        {brief(a, b, data).map((l, i) => (
          <p key={i}>
            <b>0{i + 1}</b> {l}
          </p>
        ))}
      </section>
      <div className="priority-grid">
        {teams.map((t, i) => (
          <section key={t.id} className={"panel priority-card " + sides[i]}>
            <h2>
              <ListOrdered />
              {t.name} · Draft Priority
            </h2>
            {(
              [
                ["FP1 First Picks", t.draftPriority?.firstPicks ?? []],
                ["P1 Bans", t.draftPriority?.phase1Bans ?? []],
                ["R5 Last Counters", t.draftPriority?.lastPicks ?? []],
              ] as const
            ).map(([label, items]) => (
              <div className="priority-row" key={label}>
                <small>{label}</small>
                <div className="priority-chips">
                  {items.length ? (
                    items.slice(0, 3).map((item) => {
                      const champ = data.champions.find(
                        (c) => c.id === item.champ,
                      );
                      return (
                        <span className="p-chip" key={item.champ}>
                          {champ && <Avatar c={champ} size={20} eager />}
                          {item.champ} <em>{item.count}</em>
                        </span>
                      );
                    })
                  ) : (
                    <span className="muted-sm">—</span>
                  )}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
      {teams.map((t, i) => (
        <section className="panel tableWrap" key={i}>
          <h2 className={sides[i]}>{t.name} · Roster &amp; Carry Share</h2>
          <table>
            <thead>
              <tr>
                <th>Role</th>
                <th>Player</th>
                <th>GOLD%</th>
                <th>KP%</th>
                <th title="GRID total output share incl. PvE/objectives; champion-only breakdown not provided in feed">
                  TOT DMG%*
                </th>
                <th>Vis/m</th>
                <th>Comfort ≥3</th>
                <th>Depth</th>
                <th>Top 4 · Win rate</th>
              </tr>
            </thead>
            <tbody>
              {depth(t, data).map((r) => (
                <tr key={r.role}>
                  <td>{r.role}</td>
                  <td>
                    <span className="player-cell">
                      {r.name}
                      {r.primaryCarry && (
                        <span
                          className="carry-badge"
                          title="Highest GOLD% + KP% carry lane"
                        >
                          <Crown strokeWidth={1.5} size={10} /> CARRY
                        </span>
                      )}
                    </span>
                  </td>
                  <td>{r.avgGoldPct ? r.avgGoldPct.toFixed(1) + "%" : "—"}</td>
                  <td>{r.avgKpPct ? r.avgKpPct.toFixed(1) + "%" : "—"}</td>
                  <td title="GRID total output share incl. PvE/objectives">
                    {r.avgDmgPct ? r.avgDmgPct.toFixed(1) + "%" : "—"}
                  </td>
                  <td>
                    {r.avgVisionPerMin ? r.avgVisionPerMin.toFixed(2) : "—"}
                  </td>
                  <td>{r.comfort}</td>
                  <td className={r.level}>{r.level}</td>
                  <td className="pool-cell">
                    <div className="pool-chips">
                      {r.pool.slice(0, 4).map((c) => (
                        <span className="stat" key={c.championId}>
                          <Avatar
                            c={data.champions.find(
                              (x) => x.id === c.championId,
                            )!}
                            size={25}
                          />
                          {c.championId} {pct(c.wins, c.games)}%{" "}
                          <span className="chip-n">· {c.games}g</span>
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="table-footnote">
            *TOT DMG% reflects GRID total output share (including
            objectives/PvE); Primary Carry is ranked strictly by GOLD% and KP%
            across Top/Mid/Bot.
          </p>
        </section>
      ))}
    </>
  );
}

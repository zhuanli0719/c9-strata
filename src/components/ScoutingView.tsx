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
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { ArrowLeftRight, Crown, ScanEye, Sparkles } from "lucide-react";
import {
  headToHead,
  depth,
  brief,
  metrics,
  rate,
  formatGold,
  pct,
} from "../domain/scouting";
import { sides, type Team, type Data, type Draft } from "../domain/types";
import { branch } from "../domain/draftEngine";
import { Button } from "./Layout";
import { Avatar } from "./ChampionAvatar";
import { RiftMap } from "./RiftMap";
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
  const h2h = headToHead(a, b, data);
  const colors = ["#3B82F6", "#EF4444"];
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
      <CartesianGrid vertical={false} stroke="#25334a" />
      <XAxis dataKey="label" />
      <YAxis domain={[0, 100]} width={34} />
    </>
  );
  const tooltip = (
    <Tooltip
      cursor={{ fill: "#ffffff09" }}
      contentStyle={{ background: "#070B12", border: "none" }}
    />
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
      </div>
      <div className="kpis">
        {teams.map((t, i) => {
          const m = metrics(t, data);
          return (
            <section key={i} className={"panel " + sides[i]}>
              <b>{t.name}</b>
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
            <small>Series H2H</small>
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
            <PolarGrid stroke="#334463" />
            <PolarAngleAxis dataKey="label" />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            {sides.map((s, i) => (
              <Radar
                key={s}
                isAnimationActive={false}
                name={teams[i].name}
                dataKey={s}
                fill={colors[i]}
                fillOpacity={0.22}
                stroke={colors[i]}
                strokeWidth={2}
              />
            ))}
            {tooltip}
          </RadarChart>,
          <AreaChart
            data={(["early", "mid", "late"] as const).map((k) =>
              values(k, (t) => t.tempoCurve[k]),
            )}
          >
            {axes}
            {sides.map((s, i) => (
              <Area
                key={s}
                isAnimationActive={false}
                name={teams[i].name}
                type="monotone"
                dataKey={s}
                strokeWidth={3}
                fillOpacity={0.12}
                dot
                fill={colors[i]}
                stroke={colors[i]}
              />
            ))}
            {tooltip}
          </AreaChart>,
          <BarChart
            data={sides.map((k) => values(k + " side", (t) => rate(t, k)))}
          >
            {axes}
            {sides.map((s, i) => (
              <Bar
                key={s}
                isAnimationActive={false}
                name={teams[i].name}
                dataKey={s}
                radius={[4, 4, 0, 0]}
                maxBarSize={38}
                fill={colors[i]}
              />
            ))}
            {tooltip}
          </BarChart>,
        ].map((chart, i) => (
          <section key={i} className="panel">
            <h2>
              {
                [
                  "First objective control %",
                  "Tempo · kill & objective share %",
                  "Side win rate %",
                ][i]
              }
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
          Pre-match coach brief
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
              <Sparkles />
              {t.name} · Draft priority DNA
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
          <h2 className={sides[i]}>{t.name} · Role pool &amp; carry DNA</h2>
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
                          <Crown size={10} /> CARRY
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
                          {c.championId} {pct(c.wins, c.games)}%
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

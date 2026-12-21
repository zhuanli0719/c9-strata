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
import { ArrowLeftRight, ScanEye } from "lucide-react";
import { depth, brief, metrics, rate, duration, pct } from "../domain/scouting";
import { sides, type Team, type Data } from "../domain/types";
import { Avatar } from "./ChampionAvatar";
export function ScoutingView({
  data,
  pair,
  pick,
}: {
  data: Data;
  pair: string[];
  pick: (v: string[]) => void;
}) {
  const teams = pair.map((id) => data.teams.find((t) => t.id === id)!);
  const [a, b] = teams;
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
                ["Blue − Red", m.delta + " pp"],
                ["Avg game", duration(t.avgDurationSec)],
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
      {teams.map((t, i) => (
        <section className="panel tableWrap" key={i}>
          <h2 className={sides[i]}>{t.name} · Role pool depth</h2>
          <table>
            <thead>
              <tr>
                {[
                  "Role",
                  "Player",
                  "Unique",
                  "Comfort ≥3",
                  "Depth",
                  "Top 4 · Win rate",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {depth(t, data).map((r) => (
                <tr key={r.role}>
                  <td>{r.role}</td>
                  <td>{r.name}</td>
                  <td>{r.pool.length}</td>
                  <td>{r.comfort}</td>
                  <td className={r.level}>{r.level}</td>
                  <td className="pool-cell">
                    <div className="pool-chips">
                      {r.pool.slice(0, 4).map((c) => (
                        <span className="stat" key={c.championId}>
                          <Avatar
                            c={data.champions.find((x) => x.id === c.championId)!}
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
        </section>
      ))}
    </>
  );
}

import { useState } from "react";
import { GitBranch } from "lucide-react";
import { sides, type Draft, type Data } from "../domain/types";
import { branch } from "../domain/draftEngine";
import { duration, formatGold } from "../domain/scouting";
import { Avatar } from "./ChampionAvatar";
import { Button } from "./Layout";
export function ArchiveView({
  data,
  open,
}: {
  data: Data;
  open: (d: Draft) => void;
}) {
  const [q, search] = useState(""),
    [team, select] = useState(""),
    [date, when] = useState(""),
    [filters, set] = useState({ league: "", format: "", patch: "" }),
    [limit, more] = useState(20);
  const name = (id: string) => data.teams.find((t) => t.id === id)?.name ?? id;
  const fields = ["league", "format", "patch"] as const;
  const matches = data.series_index.filter(
    (s) =>
      (!team || [s.blueTeamId, s.redTeamId].includes(team)) &&
      (!date || s.date === date) &&
      fields.every((k) => !filters[k] || filters[k] === s[k]) &&
      [s.seriesId, s.tournament, name(s.blueTeamId), name(s.redTeamId)]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="toolbar row">
        <h1>
          Series <span>Archive</span>
        </h1>
        <small>{matches.length} SERIES</small>
      </div>
      <div className="row panel tools">
        <input
          placeholder="Search team, tournament, ID"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Team"
          value={team}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All teams</option>
          {data.teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {fields.map((k) => (
          <select
            key={k}
            aria-label={k}
            value={filters[k]}
            onChange={(e) => set({ ...filters, [k]: e.target.value })}
          >
            <option value="">Any {k}</option>
            {[...new Set(data.series_index.map((s) => s[k]))]
              .sort()
              .map((v) => (
                <option key={v}>{v}</option>
              ))}
          </select>
        ))}
        <input
          aria-label="Date"
          type="date"
          value={date}
          onChange={(e) => when(e.target.value)}
        />
        <Button
          variant="ghost"
          onClick={() => {
            search("");
            select("");
            when("");
            set({ league: "", format: "", patch: "" });
          }}
        >
          Clear
        </Button>
      </div>
      {!matches.length && (
        <p>No matching series. Clear the filters to see all drafts.</p>
      )}
      {matches.slice(0, limit).map((s) => (
        <details key={s.seriesId} className="panel">
          <summary className="arch-summary">
            {s.incomplete && <span className="badge amber">Partial</span>}
            <span className="arch-date">{s.date}</span>
            <span className="badge">{s.format}</span>
            <b className="arch-match">
              <span>{name(s.blueTeamId)}</span>
              <strong>{s.score}</strong>
              <span>{name(s.redTeamId)}</span>
            </b>
            <small className="arch-meta">
              {s.tournament} · {s.patch}
            </small>
          </summary>
          {s.games.map((g, i) => (
            <article key={i}>
              <div className="row">
                <h2>
                  G{g.gameNumber} · {duration(g.durationSec)}
                </h2>
                {g.flagged && (
                  <span className="amber">Unvalidated session</span>
                )}
                <b className={g.winnerSide}>
                  {name(g[`${g.winnerSide}TeamId`])} won
                </b>
                {g.goldDiff15 != null && (
                  <span
                    className={
                      "badge " + (g.goldDiff15 >= 0 ? "blue" : "red")
                    }
                  >
                    GD@15 {formatGold(Math.abs(g.goldDiff15))}{" "}
                    {g.goldDiff15 >= 0 ? "Blue" : "Red"}
                  </span>
                )}
                {g.laneBias && g.laneBias !== "Even" && (
                  <span className="badge amber">
                    {g.laneBias} Strongside
                  </span>
                )}
                {(["Blood", "Tower", "Dragon", "Baron"] as const).map((k) => (
                  <span key={k} className={"badge " + g[`first${k}Side`]}>
                    1st {k} · {g[`first${k}Side`] || "—"}
                  </span>
                ))}
                <Button
                  className="ml-auto"
                  onClick={() => {
                    open(branch(s, i));
                  }}
                >
                  <GitBranch />
                  Branch into Fearless Simulator
                </Button>
              </div>
              {sides.map((side) => (
                <div className="row draftline" key={side}>
                  <b className={side}>
                    {side} · {name(g[`${side}TeamId`])}
                  </b>
                  {(["Bans", "Picks"] as const).map((k) => (
                    <div className="row" key={k}>
                      {k}
                      {g[`${side}${k}`].map((id, j) => (
                        <Avatar
                          key={j}
                          c={data.champions.find((c) => c.id === id)!}
                          size={30}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </article>
          ))}
        </details>
      ))}
      {matches.length > limit && (
        <Button onClick={() => more(limit + 20)}>Show more series</Button>
      )}
    </>
  );
}

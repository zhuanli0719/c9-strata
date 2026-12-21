import { roles, type Data, type Team, type Side } from "./types";
export const pct = (w: number, g: number) =>
  g ? Math.round((100 * w) / g) : 0;
export const rate = (t: Team, s: Side) => pct(t[`${s}Wins`], t[`${s}Games`]);
export const duration = (s: number) =>
  Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
export function depth(t: Team, data: Data) {
  return roles.map((role) => {
    const p = data.players.find((p) => p.teamId === t.id && p.role === role);
    const pool = p?.championPool ?? [];
    const comfort = pool.filter((c) => c.games >= 3).length;
    return {
      role,
      name: p?.name ?? "No starter",
      pool,
      comfort,
      level: comfort >= 6 ? "Deep" : comfort >= 3 ? "Standard" : "Shallow",
    };
  });
}
export function metrics(t: Team, data: Data) {
  const series = data.series_index.filter(
    (s) => !s.incomplete && [s.blueTeamId, s.redTeamId].includes(t.id),
  );
  const won = series.filter(
    (s) =>
      s.games.filter((g) => g[`${g.winnerSide}TeamId`] === t.id).length >
      s.games.length / 2,
  );
  const readiness = depth(t, data).reduce(
    (n, p) => n + Math.min(10, p.pool.length) + Math.min(10, p.comfort * 2),
    0,
  );
  return {
    series: pct(won.length, series.length),
    count: series.length,
    delta: rate(t, "blue") - rate(t, "red"),
    readiness,
  };
}
export function brief(ours: Team, enemy: Team, data: Data) {
  const rows = depth(enemy, data).sort((a, b) => a.comfort - b.comfort);
  const targets = rows
    .flatMap((r) =>
      r.pool.map((c) => ({
        ...c,
        role: r.role,
        pressure:
          (((c.wins + 1) / (c.games + 3)) * Math.log2(1 + c.games)) /
          (1 + r.comfort / 10),
      })),
    )
    .sort((a, b) => b.pressure - a.pressure)
    .filter(
      (c, i, a) => a.findIndex((x) => x.championId === c.championId) === i,
    )
    .slice(0, 3);
  const delta = metrics(ours, data).delta;
  return [
    "Target bans: " +
      (targets
        .map(
          (c) =>
            c.championId +
            " (" +
            c.role +
            " · " +
            pct(c.wins, c.games) +
            "% / " +
            c.games +
            " games)",
        )
        .join(", ") || "Insufficient pool history"),
    "Choose " +
      (delta >= 0 ? "Blue" : "Red") +
      " · " +
      ours.name +
      " has a " +
      Math.abs(delta) +
      " pp side edge.",
    enemy.firstHeraldPct >= enemy.firstBaronPct
      ? "Contest river early: " +
        enemy.name +
        " takes " +
        enemy.firstHeraldPct +
        "% of first Heralds and " +
        enemy.firstVoidgrubPct +
        "% of first grubs."
      : "Set vision before Baron: " +
        enemy.name +
        " takes " +
        enemy.firstBaronPct +
        "% of first Barons and wins " +
        enemy.baronConversionPct +
        "% after securing it.",
    "G3–5 trap: force out " +
      rows[0].role +
      " comfort early (" +
      rows[0].comfort +
      " picks with 3+ games), then pressure " +
      rows[1].role +
      ".",
  ];
}

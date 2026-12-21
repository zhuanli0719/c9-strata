import { roles, type Data, type Team, type Side, type Series } from "./types";

export type HeadToHead = {
  seriesCount: number;
  ourSeriesWins: number;
  enemySeriesWins: number;
  ourGameWins: number;
  enemyGameWins: number;
  avgGd15: number | null;
  recent: Series[];
};

export function headToHead(ours: Team, enemy: Team, data: Data): HeadToHead {
  const series = data.series_index
    .filter(
      (s) =>
        !s.incomplete &&
        ((s.blueTeamId === ours.id && s.redTeamId === enemy.id) ||
          (s.redTeamId === ours.id && s.blueTeamId === enemy.id)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  let ourSeriesWins = 0,
    enemySeriesWins = 0,
    ourGameWins = 0,
    enemyGameWins = 0;
  let gold = 0,
    samples = 0;
  for (const s of series) {
    let wins = 0;
    for (const g of s.games) {
      if (g[`${g.winnerSide}TeamId`] === ours.id) wins++;
      if (g.goldDiff15 != null) {
        gold += g.blueTeamId === ours.id ? g.goldDiff15 : -g.goldDiff15;
        samples++;
      }
    }
    ourGameWins += wins;
    enemyGameWins += s.games.length - wins;
    if (wins > s.games.length / 2) ourSeriesWins++;
    if (wins < s.games.length / 2) enemySeriesWins++;
  }
  return {
    seriesCount: series.length,
    ourSeriesWins,
    enemySeriesWins,
    ourGameWins,
    enemyGameWins,
    avgGd15: samples ? gold / samples : null,
    recent: series.slice(0, 3),
  };
}

export const pct = (w: number, g: number) =>
  g ? Math.round((100 * w) / g) : 0;
export const rate = (t: Team, s: Side) => pct(t[`${s}Wins`], t[`${s}Games`]);
export const duration = (s: number) =>
  Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
export const formatGold = (v: number) => {
  const rounded = Math.round(v);
  if (!rounded) return "0g";
  const sign = rounded > 0 ? "+" : "−";
  const abs = Math.abs(rounded);
  return abs >= 1000 ? `${sign}${(abs / 1000).toFixed(1)}k` : `${sign}${abs}g`;
};
export function zoneLabel(gx: number, gy: number): string {
  if (gx <= 2 && gy <= 2) return "Blue Base";
  if (gx >= 9 && gy >= 9) return "Red Base";
  const river = Math.abs(gx + gy - 11) <= 1;
  if (river) {
    if (gx >= 3 && gx <= 4 && gy >= 6 && gy <= 8) return "Top River / Grubs";
    if (gx >= 7 && gx <= 8 && gy >= 3 && gy <= 5) return "Bot River / Dragon";
    return "Mid Lane";
  }
  if (gx <= 2 || gy >= 9) return "Top Lane";
  if (gy <= 2 || gx >= 9) return "Bot Lane";
  if (Math.abs(gx - gy) <= 1) return "Mid Lane";
  return gx < gy ? "Top Jungle" : "Bot Jungle";
}
export function depth(t: Team, data: Data) {
  const base = roles.map((role) => {
    const p = data.players.find((p) => p.teamId === t.id && p.role === role);
    const pool = p?.championPool ?? [];
    const comfort = pool.filter((c) => c.games >= 3).length;
    const avgGoldPct = p?.avgGoldPct ?? 0;
    const avgKpPct = p?.avgKpPct ?? 0;
    const avgDmgPct = p?.avgDmgPct ?? 0;
    const avgVisionPerMin = p?.avgVisionPerMin ?? 0;
    return {
      role,
      name: p?.name ?? "No starter",
      pool,
      comfort,
      avgGoldPct,
      avgKpPct,
      avgDmgPct,
      avgVisionPerMin,
      carryScore: avgGoldPct + avgKpPct * 0.2,
      level: comfort >= 6 ? "Deep" : comfort >= 3 ? "Standard" : "Shallow",
    };
  });
  const bestCarry = base
    .filter(
      (r) =>
        (r.role === "Top" || r.role === "Mid" || r.role === "Bot") &&
        r.avgGoldPct > 0,
    )
    .sort((a, b) => b.carryScore - a.carryScore)[0];
  return base.map(({ carryScore: _score, ...r }) => ({
    ...r,
    primaryCarry: Boolean(bestCarry && bestCarry.role === r.role),
  }));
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
    (() => {
      const carry = rows.find((r) => r.primaryCarry);
      const bias = enemy.sideBias;
      const lean = !bias
        ? "Neutral early map"
        : bias.topsidePct >= 52
          ? `Topside strongside (${bias.topsidePct}%, ${bias.topScuttlePct}% top scuttle)`
          : bias.topsidePct <= 48
            ? `Botside strongside (${100 - bias.topsidePct}%, ${bias.botScuttlePct}% bot scuttle)`
            : `Balanced map (${bias.topsidePct}% top / ${100 - bias.topsidePct}% bot)`;
      const gd =
        enemy.avgGoldDiff15 != null
          ? ` · GD@15 ${formatGold(enemy.avgGoldDiff15)}`
          : "";
      const carryTxt = carry
        ? ` · Primary carry: ${carry.name} (${carry.role}, ${carry.avgGoldPct}% GOLD / ${carry.avgKpPct}% KP)`
        : "";
      return `Early map & carry: ${lean}${gd}${carryTxt}.`;
    })(),
  ];
}

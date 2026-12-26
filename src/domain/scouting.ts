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

export type SelfScoutTell = {
  tag: string;
  headline: string;
  detail: string;
  sample: string;
};

export function selfScout(t: Team, data: Data): SelfScoutTell[] {
  const bWr = rate(t, "blue");
  const rWr = rate(t, "red");
  const delta = bWr - rWr;
  const sideHeadline =
    delta >= 8
      ? `Blue-side reliant (+${delta} pp)`
      : delta <= -8
        ? `Red-side comfort (+${Math.abs(delta)} pp)`
        : `Balanced side split (${Math.abs(delta)} pp gap)`;
  const fp1 = t.draftPriority?.firstPicks[0];
  const r5 = t.draftPriority?.lastPicks[0];
  const priorityHeadline = fp1
    ? `FP1 telegraph: ${fp1.champ}`
    : "No dominant FP1 habit";
  const priorityDetail = [
    fp1 ? `First-picked ${fp1.count}×` : "Spread across multiple openers",
    r5 ? `R5 counter anchor: ${r5.champ} (${r5.count}×)` : "No locked R5 anchor",
  ].join(" · ");
  const prioritySample = `n=${(fp1?.count ?? 0) + (r5?.count ?? 0)} slot picks`;

  const rows = depth(t, data).sort(
    (a, b) => a.comfort - b.comfort || a.pool.length - b.pool.length,
  );
  const weak = rows[0];
  const bias = t.sideBias;
  const pathHeadline = !bias
    ? "No plate/scuttle bias tracked"
    : bias.topsidePct >= 52
      ? `Opponents expect Topside (${bias.topsidePct}%)`
      : bias.topsidePct <= 48
        ? `Opponents expect Botside (${100 - bias.topsidePct}%)`
        : `Even split (${bias.topsidePct}% top)`;
  const pathDetail = bias
    ? `Plates T ${bias.topPlates.toFixed(1)} / M ${bias.midPlates.toFixed(1)} / B ${bias.botPlates.toFixed(1)} · Scuttles T ${bias.topScuttlePct}% / B ${bias.botScuttlePct}%`
    : "Early turret-plate & river-scuttle telemetry unavailable.";

  return [
    {
      tag: "Side Tell",
      headline: sideHeadline,
      detail: `Blue ${t.blueWins}–${t.blueGames - t.blueWins} (${bWr}%) vs Red ${t.redWins}–${t.redGames - t.redWins} (${rWr}%)`,
      sample: `n=${t.games}g`,
    },
    {
      tag: "Draft Priority",
      headline: priorityHeadline,
      detail: priorityDetail,
      sample: prioritySample,
    },
    {
      tag: "Pinch Risk",
      headline: weak
        ? `${weak.role} is thinnest (${weak.comfort} comfort ≥3g)`
        : "Insufficient roster data",
      detail: weak
        ? `${weak.name} holds ${weak.pool.length} total champions played — prime target in Fearless G3–5.`
        : "Load a team with full starter telemetry.",
      sample: weak ? `n=${weak.pool.reduce((s, c) => s + c.games, 0)}g` : "n=0g",
    },
    {
      tag: "Pathing Tell",
      headline: pathHeadline,
      detail: pathDetail,
      sample: `n=${t.games}g`,
    },
  ];
}

import type { Data, Draft } from "./types";
import { sequence, locks, compProfile } from "./draftEngine";
import { brief, formatGold } from "./scouting";
export function dossier(d: Draft, data: Data) {
  const team = (id: string) => data.teams.find((t) => t.id === id)!;
  const blue = team(d.blueTeamId),
    red = team(d.redTeamId);
  const badge =
    (data.live ? "GRID LIVE" : "GRID DATA") +
    (data.manifest?.gamesCount
      ? ` · ${data.manifest.gamesCount.toLocaleString()} GAMES`
      : "");
  const compLines = (["blue", "red"] as const).map((s) => {
    const p = compProfile(d, data, s);
    const label = s === "blue" ? blue.name : red.name;
    const warn = p.warnings.length ? " · Warnings: " + p.warnings.join(", ") : "";
    return `- ${label} (${s}): ${p.archetype} · AD ${p.ad} / AP ${p.ap} / MIX ${p.mixed}${warn}`;
  });
  return [
    "# C9 Strata / " + blue.name + " vs " + red.name,
    badge + " · BO" + d.format + " · " + d.rule,
    ...d.history.flatMap((g) => [
      "## G" +
        g.gameNumber +
        " · " +
        team(g[g.winnerSide === "blue" ? "blueTeamId" : "redTeamId"]).name +
        " won",
      ...(["blue", "red"] as const).map(
        (s) =>
          team(g[`${s}TeamId`]).name +
          " / " +
          s +
          " · Bans: " +
          g[`${s}Bans`].join(", ") +
          " · Picks: " +
          g[`${s}Picks`].join(", "),
      ),
    ]),
    "## Current board",
    ...d.moves.map(
      (c, i) => "- " + sequence[i].kind + " " + sequence[i].label + " · " + c,
    ),
    ...(["blue", "red"] as const).map(
      (s) => s + " locks: " + ([...locks(d, s)].join(", ") || "None"),
    ),
    "## Comp Telemetry",
    ...compLines,
    "## Early Map & Draft DNA",
    ...[blue, red].map((t) => {
      const fp1 = t.draftPriority?.firstPicks[0]?.champ ?? "—";
      const r5 = t.draftPriority?.lastPicks[0]?.champ ?? "—";
      const topPct = t.sideBias?.topsidePct ?? 50;
      return `- ${t.name}: GD@15 ${formatGold(t.avgGoldDiff15 ?? 0)} · Baron PP ${formatGold(t.avgBaronPowerPlay ?? 0)} · Topside ${topPct}% · FP1 ${fp1} · R5 ${r5}`;
    }),
    "## Coach brief",
    ...(blue.id === d.ourTeamId
      ? brief(blue, red, data)
      : brief(red, blue, data)
    ).map((b) => "- " + b),
    "## Notes",
    d.note,
  ].join("\n\n");
}
export function download(d: Draft, data: Data, json = false) {
  const text = dossier(d, data);
  const url = URL.createObjectURL(
    new Blob(
      [json ? JSON.stringify({ draft: d, dossier: text }, null, 2) : text],
      { type: json ? "application/json" : "text/markdown" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "C9-Strata." + (json ? "json" : "md");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

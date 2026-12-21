import type { Data, Draft } from "./types";
import { sequence, locks } from "./draftEngine";
import { brief } from "./scouting";
export function dossier(d: Draft, data: Data) {
  const team = (id: string) => data.teams.find((t) => t.id === id)!;
  const blue = team(d.blueTeamId),
    red = team(d.redTeamId);
  return [
    "# C9 Strata / " + blue.name + " vs " + red.name,
    (data.live ? "GRID LIVE" : "DEMO SNAPSHOT") +
      " · BO" +
      d.format +
      " · " +
      d.rule,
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

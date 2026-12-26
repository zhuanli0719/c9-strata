import type { Data, Draft, SeriesPlan } from "./types";
import {
  apply,
  over,
  sequence,
  locks,
  compProfile,
  planConflicts,
} from "./draftEngine";
import { brief, formatGold } from "./scouting";
function base64Url(binary: string) {
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

export function encodeDraft(d: Draft): string {
  const cleanPlan: Record<string, string[]> = {};
  if (d.plan) {
    for (const [k, v] of Object.entries(d.plan)) {
      if (v && v.length > 0) cleanPlan[k] = v;
    }
  }
  const payload: Record<string, unknown> = {
    b: d.blueTeamId,
    r: d.redTeamId,
    o: d.ourTeamId,
    f: d.format,
    u: d.rule,
    m: d.moves,
    n: d.note,
    h: d.history.map((g) => [
      g.blueTeamId,
      g.redTeamId,
      g.winnerSide,
      g.bluePicks,
      g.redPicks,
      g.blueBans,
      g.redBans,
    ]),
  };
  if (Object.keys(cleanPlan).length > 0) payload.p = cleanPlan;
  const json = JSON.stringify(payload);
  const binary = Array.from(new TextEncoder().encode(json), (x) =>
    String.fromCharCode(x),
  ).join("");
  return "draft=" + base64Url(binary);
}

export function decodeDraft(hash: string, data: Data): Draft | null {
  try {
    const token = /^#?draft=([A-Za-z0-9_-]+)$/.exec(hash)?.[1];
    if (!token) return null;
    const binary = atob(token.replaceAll("-", "+").replaceAll("_", "/"));
    if (base64Url(binary) !== token) return null;
    const bytes = Uint8Array.from(binary, (x) => x.charCodeAt(0));
    const value: unknown = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    );
    if (!value || typeof value !== "object" || Array.isArray(value))
      return null;
    const { b, r, o, f, u, m, n, h, p } = value as Record<string, unknown>;
    const team = (id: unknown): id is string =>
      data.teams.some((t) => t.id === id);
    const ids = new Set(data.champions.map((c) => c.id));
    const valid = (list: unknown): list is string[] =>
      Array.isArray(list) && list.every((id) => ids.has(id));
    if (
      !team(b) ||
      !team(r) ||
      b === r ||
      (o !== b && o !== r) ||
      (f !== 3 && f !== 5) ||
      (u !== "Hard Fearless" && u !== "Soft Fearless" && u !== "Standard") ||
      typeof n !== "string" ||
      !valid(m) ||
      m.length > sequence.length ||
      !Array.isArray(h) ||
      h.length > f
    )
      return null;
    let parsedPlan: SeriesPlan | undefined;
    if (p !== undefined) {
      if (!p || typeof p !== "object" || Array.isArray(p)) return null;
      parsedPlan = {};
      for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
        if (!/^[1-5]$/.test(k) || Number(k) > f || !valid(v)) return null;
        const unique = [...new Set(v)];
        if (unique.length > 0) parsedPlan[Number(k)] = unique;
      }
      if (!Object.keys(parsedPlan).length) parsedPlan = undefined;
    }
    let draft: Draft = {
      blueTeamId: b,
      redTeamId: r,
      ourTeamId: o,
      format: f,
      rule: u,
      moves: [],
      history: [],
      note: n,
      ...(parsedPlan ? { plan: parsedPlan } : {}),
    };
    const five = (list: unknown): list is string[] =>
      valid(list) && list.length === 5;
    for (const row of h as unknown[]) {
      if (!Array.isArray(row) || row.length !== 7 || over(draft)) return null;
      const [blue, red, winner, bp, rp, bb, rb] = row as unknown[];
      if (
        !((blue === b && red === r) || (blue === r && red === b)) ||
        (winner !== "blue" && winner !== "red") ||
        !five(bp) ||
        !five(rp) ||
        !five(bb) ||
        !five(rb) ||
        new Set([...bp, ...rp, ...bb, ...rb]).size !== 20
      )
        return null;
      draft.history.push({
        blueTeamId: blue,
        redTeamId: red,
        winnerSide: winner,
        gameNumber: draft.history.length + 1,
        durationSec: 0,
        bluePicks: bp,
        redPicks: rp,
        blueBans: bb,
        redBans: rb,
        firstBloodSide: null,
        firstBaronSide: null,
        firstTowerSide: null,
        firstDragonSide: null,
      });
    }
    for (const id of m) {
      const next = apply(draft, id);
      if (next === draft) return null;
      draft = next;
    }
    return draft;
  } catch {
    return null;
  }
}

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
    const warn = p.warnings.length
      ? " · Warnings: " + p.warnings.join(", ")
      : "";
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
    ...(d.plan &&
    Object.values(d.plan).some((list) => list && list.length > 0)
      ? [
          "## Series Blueprint",
          ...Object.entries(d.plan)
            .map(([g, list]) => [Number(g), list ?? []] as const)
            .filter(([, list]) => list.length > 0)
            .sort((a, b) => a[0] - b[0])
            .map(([g, list]) => `- G${g}: ${list.join(", ")}`),
          ...planConflicts(d).map(
            (c) => `- CONFLICT G${c.gameNumber} ${c.championId}: ${c.detail}`,
          ),
        ]
      : []),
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

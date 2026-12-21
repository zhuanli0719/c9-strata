export function csv(line) {
  const fields = [];
  let s = "",
    quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        s += c;
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === ",") {
      fields.push(s);
      s = "";
    } else s += c;
  }
  return [...fields, s];
}
export function objective(type) {
  if (type === "player-killed-player") return "Blood";
  if (/^(team|player)-destroyed-tower$/.test(type)) return "Tower";
  if (!type.startsWith("player-completed-slay")) return;
  if (/Drake$|Dragon$/.test(type)) return "Dragon";
  return ["VoidGrub", "RiftHerald", "Baron"]
    .map((s, i) =>
      type.endsWith(s) ? ["Voidgrub", "Herald", "Baron"][i] : null,
    )
    .find(Boolean);
}
export function extract(buffer, stats, sessions = new Map()) {
  const games = [],
    seen = new Map();
  let tournament = "",
    format,
    seriesId;
  for (let start = 0; start < buffer.length;) {
    let stop = buffer.indexOf(10, start);
    if (stop < 0) stop = buffer.length;
    const line = buffer.toString("utf8", start, stop);
    start = stop + 1;
    if (
      !line.trim() ||
      !/-ended-game|tournament-started-series|player-killed-player|destroyed-tower|player-completed-slay/.test(
        line,
      )
    )
      continue;
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      stats.badLines++;
      continue;
    }
    seriesId = row.seriesId;
    for (const e of row.events) {
      if (e.type === "tournament-started-series")
        tournament = e.actor.state.name;
      const obj = objective(e.type);
      if (obj) {
        const delta = e.seriesStateDelta?.games?.at(-1);
        const state =
          e.seriesState?.games?.find((g) => g.id === delta?.id) ??
          e.seriesState?.games?.at(-1);
        const id = delta?.id ?? state?.id,
          side = e.actor.state.side;
        if (!side || !id) continue;
        if (!seen.has(id)) seen.set(id, { tempo: [[], [], []] });
        const record = seen.get(id);
        record["first" + obj + "Side"] ??= side;
        const seconds = state?.clock?.currentSeconds;
        if (seconds != null)
          record.tempo[seconds < 900 ? 0 : seconds < 1500 ? 1 : 2].push(side);
      }
      if (e.type === "series-ended-game") {
        const g = e.target.state;
        format = e.actor.state.format?.replace("best-of-", "BO");
        if (
          !g.teams?.some((t) => t.won) ||
          g.teams.some(
            (t) => t.players.filter((p) => p.character?.name).length !== 5,
          )
        ) {
          console.warn("Skipping incomplete game", seriesId, g.sequenceNumber);
          stats.skipped++;
          continue;
        }
        const event = seen.get(g.id) ?? { tempo: [[], [], []] };
        event.flagged = sessions.get(g.id) === false;
        const game = {
          gameNumber: g.sequenceNumber,
          durationSec: g.clock.currentSeconds,
          winnerSide: g.teams.find((t) => t.won).side,
          patch: g.titleVersion?.name,
          date: g.startedAt.slice(0, 10),
          ...event,
        };
        for (const k of [
          "Blood",
          "Dragon",
          "Tower",
          "Voidgrub",
          "Herald",
          "Baron",
        ])
          game["first" + k + "Side"] ??= null;
        for (const t of g.teams) {
          game[t.side + "TeamId"] = t.id;
          for (const type of ["ban", "pick"])
            game[t.side + (type === "ban" ? "Bans" : "Picks")] = g.draftActions
              .filter((a) => a.type === type && a.drafter.id === t.id)
              .map((a) => a.draftable.name)
              .filter(Boolean);
          if (game[t.side + "Picks"].length !== 5)
            game[t.side + "Picks"] = t.players
              .map((p) => p.character?.name)
              .filter(Boolean);
        }
        games.push({
          game,
          teams: g.teams.map((t) => ({
            id: t.id,
            name: t.name,
            side: t.side,
            players: t.players
              .filter((p) => p.character?.name)
              .map((p) => ({
                id: p.id,
                name: p.name,
                c: p.character.name,
                k: p.kills,
                d: p.deaths,
                a: p.killAssistsGiven,
              })),
          })),
        });
      }
    }
  }
  return { seriesId, tournament, format, games };
}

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
export function plateLane(type) {
  const m = /^player-completed-destroyTurretPlate(Top|Mid|Bot)1$/.exec(type);
  return m ? m[1].toLowerCase() : undefined;
}
export function scuttleSide(type) {
  const m = /^player-completed-slayRiftScuttler(Top|Bot)$/.exec(type);
  return m ? m[1].toLowerCase() : undefined;
}
function ensureRecord(seen, id) {
  if (!seen.has(id)) {
    seen.set(id, {
      tempo: [[], [], []],
      earlyKills: [],
      plates: {
        blue: { top: 0, mid: 0, bot: 0 },
        red: { top: 0, mid: 0, bot: 0 },
      },
      scuttles: {
        blue: { top: 0, bot: 0 },
        red: { top: 0, bot: 0 },
      },
      nw15: null,
      hasFB: false,
    });
  }
  return seen.get(id);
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
      !(
        /-ended-game|tournament-started-series|player-killed-player|destroyed-tower|player-completed-slay|destroyTurretPlate/.test(
          line,
        ) || line.includes('"currentSeconds":9')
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
      const lane = plateLane(e.type);
      const sc = scuttleSide(e.type);
      const delta = e.seriesStateDelta?.games?.at(-1);
      const state =
        e.seriesState?.games?.find((g) => g.id === delta?.id) ??
        e.seriesState?.games?.at(-1);
      const id = delta?.id ?? state?.id;
      const seconds = state?.clock?.currentSeconds;
      const side = e.actor?.state?.side;

      if (
        id &&
        seconds != null &&
        seconds >= 900 &&
        seconds < 1020 &&
        state?.teams?.length === 2
      ) {
        const record = ensureRecord(seen, id);
        if (
          !record.nw15 &&
          state.teams.every(
            (t) => t.id && typeof t.netWorth === "number" && t.netWorth > 0,
          )
        ) {
          record.nw15 = Object.fromEntries(
            state.teams.map((t) => [t.id, t.netWorth]),
          );
        }
      }

      if (id && (side === "blue" || side === "red")) {
        if (obj) {
          const record = ensureRecord(seen, id);
          record["first" + obj + "Side"] ??= side;
          if (seconds != null)
            record.tempo[seconds < 900 ? 0 : seconds < 1500 ? 1 : 2].push(side);
          if (e.type === "player-killed-player" && seconds != null && seconds < 900) {
            const allPlayers = (state?.teams || []).flatMap(
              (t) => t.players || [],
            );
            const victim = allPlayers.find((p) => p.id === e.target?.id);
            const killer = allPlayers.find((p) => p.id === e.actor?.id);
            const pos = victim?.position ?? killer?.position;
            const fb = !record.hasFB;
            record.hasFB = true;
            if (
              pos &&
              typeof pos.x === "number" &&
              typeof pos.y === "number"
            ) {
              record.earlyKills.push({
                side,
                x: Math.round(pos.x),
                y: Math.round(pos.y),
                fb,
              });
            }
          }
        }
        if (lane) {
          const record = ensureRecord(seen, id);
          record.plates[side][lane]++;
        }
        if (sc && (seconds == null || seconds < 900)) {
          const record = ensureRecord(seen, id);
          record.scuttles[side][sc]++;
        }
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
        const event = seen.get(g.id) ?? ensureRecord(seen, g.id);
        const winnerSide = g.teams.find((t) => t.won).side;
        const game = {
          gameNumber: g.sequenceNumber,
          durationSec: g.clock.currentSeconds,
          winnerSide,
          patch: g.titleVersion?.name,
          date: g.startedAt.slice(0, 10),
          flagged: sessions.get(g.id) === false,
          tempo: event.tempo,
        };
        for (const k of [
          "Blood",
          "Dragon",
          "Tower",
          "Voidgrub",
          "Herald",
          "Baron",
        ])
          game["first" + k + "Side"] = event["first" + k + "Side"] ?? null;
        for (const t of g.teams) {
          game[t.side + "TeamId"] = t.id;
          for (const type of ["ban", "pick"])
            game[t.side + (type === "ban" ? "Bans" : "Picks")] = (
              g.draftActions || []
            )
              .filter((a) => a.type === type && a.drafter.id === t.id)
              .map((a) => a.draftable.name)
              .filter(Boolean);
          if (game[t.side + "Picks"].length !== 5)
            game[t.side + "Picks"] = t.players
              .map((p) => p.character?.name)
              .filter(Boolean);
        }
        const blueNW = event.nw15?.[game.blueTeamId];
        const redNW = event.nw15?.[game.redTeamId];
        game.goldDiff15 =
          blueNW != null && redNW != null ? Math.round(blueNW - redNW) : null;
        const topScore =
          event.plates[winnerSide].top + event.scuttles[winnerSide].top;
        const botScore =
          event.plates[winnerSide].bot + event.scuttles[winnerSide].bot;
        game.laneBias =
          topScore - botScore >= 2
            ? "Top"
            : botScore - topScore >= 2
              ? "Bot"
              : "Even";

        const actions = (g.draftActions || [])
          .slice()
          .sort((a, b) => (a.sequenceNumber ?? 0) - (b.sequenceNumber ?? 0));
        const picks = actions.filter(
          (a) => a.type === "pick" && a.draftable?.name && a.drafter?.id,
        );
        const bans = actions.filter(
          (a) => a.type === "ban" && a.draftable?.name && a.drafter?.id,
        );
        const draftOrder = {
          firstPick: picks[0]
            ? { teamId: picks[0].drafter.id, champ: picks[0].draftable.name }
            : null,
          lastPick: picks.at(-1)
            ? {
                teamId: picks.at(-1).drafter.id,
                champ: picks.at(-1).draftable.name,
              }
            : null,
          phase1Bans: bans.slice(0, 6).map((a) => ({
            teamId: a.drafter.id,
            champ: a.draftable.name,
          })),
        };

        games.push({
          game,
          telemetry: {
            earlyKills: event.earlyKills,
            plates: event.plates,
            scuttles: event.scuttles,
            draftOrder,
          },
          teams: g.teams.map((t) => ({
            id: t.id,
            name: t.name,
            side: t.side,
            baronPowerPlays: (t.baronPowerPlays || [])
              .map((b) => b.value)
              .filter((v) => typeof v === "number"),
            visionPerMin:
              typeof t.visionScorePerMinute === "number"
                ? t.visionScorePerMinute
                : 0,
            players: t.players
              .filter((p) => p.character?.name)
              .map((p) => ({
                id: p.id,
                name: p.name,
                c: p.character.name,
                k: p.kills,
                d: p.deaths,
                a: p.killAssistsGiven,
                dmgPct:
                  typeof p.damagePercentage === "number"
                    ? p.damagePercentage
                    : 0,
                goldPct:
                  typeof p.moneyPercentage === "number" ? p.moneyPercentage : 0,
                kp:
                  typeof p.killParticipation === "number"
                    ? p.killParticipation
                    : 0,
                visPerMin:
                  typeof p.visionScorePerMinute === "number"
                    ? p.visionScorePerMinute
                    : 0,
                fwdPct:
                  typeof p.forwardPercentage === "number"
                    ? p.forwardPercentage
                    : 0,
              })),
          })),
        });
      }
    }
  }
  return { seriesId, tournament, format, games };
}

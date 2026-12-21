import fs from "node:fs";
import path from "node:path";
import { zstdDecompressSync } from "node:zlib";
import { extract, csv } from "./parser.mjs";
import { profile, roles } from "./catalog.mjs";
const root = path.resolve(
  process.env.STL_DATA_DIR || "../stl-hackathon-2026-grid-starter",
);
const dir = path.join(root, "lol");
if (!fs.existsSync(dir)) {
  console.log(
    "GRID not mounted; using committed demo snapshot on clean builds.",
  );
  process.exit(0);
}
const names = new Map(
  fs
    .readFileSync(path.join(root, "meta/teams.csv"), "utf8")
    .split(/\r?\n/)
    .map(csv)
    .filter((r) => r[0] === "lol")
    .map((r) => [r[1], r[2]]),
);
const sessions = new Map(
  fs
    .readFileSync(path.join(root, "meta/games.csv"), "utf8")
    .split(/\r?\n/)
    .map(csv)
    .filter((r) => r[0] === "lol")
    .map((r) => [r[2], r.at(-1) === "True"]),
);
const stats = { badLines: 0, skipped: 0, failed: 0, files: 0 };
const records = [];
for (const file of fs
  .readdirSync(dir)
  .sort()
  .filter((f) => f.endsWith(".jsonl.zst"))) {
  try {
    const r = extract(
      zstdDecompressSync(fs.readFileSync(path.join(dir, file)), {
        maxOutputLength: 256 * 1024 ** 2,
      }),
      stats,
      sessions,
    );
    if (r.games.length) records.push(r);
    else stats.skipped++;
  } catch (err) {
    stats.failed++;
    console.warn(file, err.message);
  }
  if (++stats.files % 100 === 0) console.log(stats.files, "series read");
}
if (!records.length) throw Error("No valid games");
console.log(
  stats,
  "peak MiB",
  Math.ceil(process.resourceUsage().maxRSS / 1024),
);
const pct = (n, d) => (d ? Math.round((n * 100) / d) : 0);
const sorted = (o) =>
  Object.keys(o).sort((a, b) => o[b] - o[a] || a.localeCompare(b));
const add = (o, k, n = 1) => (o[k] = (o[k] || 0) + n);
const base = () => ({
  games: 0,
  wins: 0,
  blueWins: 0,
  blueGames: 0,
  redWins: 0,
  redGames: 0,
});
const objectives = ["Blood", "Tower", "Dragon", "Voidgrub", "Herald", "Baron"];
const phases = ["early", "mid", "late"];
const teams = {},
  players = {},
  champions = {},
  pairs = {},
  index = [];
// GRID array order varies. Infer each player's primary role by club from champion usage.
const priors = [
  "Aatrox Ambessa Camille Chogath Darius DrMundo Fiora Gangplank Garen Gnar Gragas Gwen Irelia Jax Jayce KSante Kennen Kled Malphite Mordekaiser Nasus Olaf Ornn Quinn Renekton Riven Rumble Sett Shen Singed Sion Tryndamere Urgot Yorick Zaahen",
  "Amumu Brand Diana Ekko Elise Fiddlesticks Hecarim Ivern JarvanIV Karthus Khazix Kindred LeeSin Lillia Maokai Naafiri Nidalee Nocturne Pantheon Rammus RekSai Sejuani Shyvana Skarner Talon Trundle Udyr Vi Viego Volibear Warwick MonkeyKing XinZhao Zac Zyra",
  "Ahri Akali Anivia Annie AurelionSol Aurora Azir Cassiopeia Galio Hwei Kassadin Leblanc Lissandra Malzahar Mel Orianna Qiyana Ryze Swain Sylas Syndra Taliyah TwistedFate Veigar Vex Viktor Vladimir Xerath Yasuo Yone Zed Zoe",
  "Aphelios Ashe Caitlyn Corki Draven Ezreal Jhin Jinx Kaisa Kalista KogMaw Lucian MissFortune Nilah Samira Senna Sivir Smolder Tristana Twitch Varus Vayne Xayah Yunara Zeri Ziggs",
  "Alistar Bard Blitzcrank Braum Janna Karma Leona Lulu Lux Milio Morgana Nami Nautilus Neeko Poppy Pyke Rakan Rell Renata Seraphine Sona Soraka TahmKench Taric Thresh Yuumi Zilean",
].map((s) => s.split(" "));
const votes = {};
for (const { games } of records)
  for (const { teams } of games)
    for (const t of teams)
      for (const p of t.players) {
        const i = priors.findIndex((set) => set.includes(profile(p.c).key));
        if (i >= 0) add((votes[t.id + "-" + p.id] ??= {}), roles[i]);
      }
const champ = (name) =>
  (champions[name] ??= {
    ...profile(name),
    ...base(),
    bans: 0,
    synergies: {},
    counters: {},
    lanes: {},
  });
function count(x, s, w) {
  x.games++;
  x.wins += w;
  x[s + "Games"]++;
  x[s + "Wins"] += w;
}
for (const { seriesId, tournament, format, games } of records) {
  const { date, blueTeamId, redTeamId, patch } = games[0].game;
  const league = tournament.split(" - ")[0];
  let wins = 0;
  for (const { game: g, teams: sides } of games) {
    wins += Number(g[g.winnerSide + "TeamId"] === blueTeamId);
    for (const side of sides) {
      const { id, side: s } = side,
        name = names.get(id) || side.name,
        w = Number(g.winnerSide === s);
      const t = (teams[id] ??= {
        id,
        name,
        shortName: name.startsWith("Cloud9")
          ? "C9"
          : name.split(" ").length > 1
            ? name
                .split(" ")
                .map((v) => v[0])
                .join("")
                .slice(0, 4)
                .toUpperCase()
            : name.slice(0, 3).toUpperCase(),
        league,
        ...base(),
        avgDurationSec: 0,
        baronConversionPct: 0,
        tempoCurve: {},
        totals: {},
        topPicks: {},
        topBans: {},
        rolePools: Object.fromEntries(roles.map((r) => [r, {}])),
      });
      count(t, s, w);
      t.avgDurationSec += g.durationSec;
      for (const k of objectives)
        add(t, "first" + k + "Pct", Number(g["first" + k + "Side"] === s));
      if (g.firstBaronSide === s) t.baronConversionPct += w;
      phases.forEach((k, i) => {
        add(t.tempoCurve, k, g.tempo[i].filter((v) => v === s).length);
        add(t.totals, k, g.tempo[i].length);
      });
      for (const c of g[s + "Bans"]) {
        champ(c).bans++;
        add(t.topBans, c);
      }
      side.players.forEach(({ id: pid, name, c, k, d, a }, i) => {
        const role = sorted(votes[id + "-" + pid] ?? {})[0] ?? roles[i],
          ch = champ(c);
        count(ch, s, w);
        add(ch.lanes, role);
        add(t.topPicks, c);
        add(t.rolePools[role], c);
        const p = (players[id + "-" + pid + "-" + role] ??= {
          id: pid,
          name: name.trim(),
          teamId: id,
          role,
          games: 0,
          championPool: {},
        });
        p.games++;
        const pool = (p.championPool[c] ??= {
          championId: c,
          games: 0,
          wins: 0,
          kills: 0,
          deaths: 0,
          assists: 0,
        });
        pool.games++;
        pool.wins += w;
        pool.kills += k || 0;
        pool.deaths += d || 0;
        pool.assists += a || 0;
        for (const other of sides)
          for (const { c: b } of other.players) {
            if (c === b) continue;
            const key =
              (other.id === id ? "ally" : "enemy") + "|" + c + "|" + b;
            const pair = (pairs[key] ??= { games: 0, wins: 0 });
            pair.games++;
            pair.wins += w;
          }
      });
    }
    delete g.tempo;
  }
  const incomplete =
    Math.max(wins, games.length - wins) <
    Math.ceil(Number(format.slice(2)) / 2);
  index.push({
    seriesId,
    date,
    patch,
    tournament,
    league,
    format,
    incomplete,
    blueTeamId,
    redTeamId,
    score: wins + "–" + (games.length - wins),
    games: games.map((x) => x.game),
  });
}
for (const t of Object.values(teams)) {
  t.avgDurationSec = Math.round(t.avgDurationSec / t.games);
  t.baronConversionPct = pct(t.baronConversionPct, t.firstBaronPct);
  for (const k of objectives)
    t["first" + k + "Pct"] = pct(t["first" + k + "Pct"], t.games);
  for (const k of phases) t.tempoCurve[k] = pct(t.tempoCurve[k], t.totals[k]);
  delete t.totals;
  for (const k of ["topPicks", "topBans"]) t[k] = sorted(t[k]).slice(0, 15);
  for (const r of roles) t.rolePools[r] = sorted(t.rolePools[r]);
}
for (const p of Object.values(players))
  p.championPool = Object.values(p.championPool).sort(
    (a, b) => b.games - a.games,
  );
const synergies = [];
for (const [key, v] of Object.entries(pairs).sort(
  (a, b) => b[1].games - a[1].games,
)) {
  const [kind, a, b] = key.split("|"),
    dest = champions[a][kind === "ally" ? "synergies" : "counters"];
  if (v.games < 5 || Object.keys(dest).length >= 12) continue;
  dest[b] = pct(v.wins, v.games);
  if (kind === "ally" && a < b)
    synergies.push({ a, b, games: v.games, winrate: dest[b] });
}
for (const c of Object.values(champions)) {
  const lanes = sorted(c.lanes).filter(
    (r) => c.lanes[r] >= Math.max(2, c.games * 0.12),
  );
  const primary = priors.findIndex((set) => set.includes(c.key));
  if (lanes.length) c.roles = lanes;
  else if (primary >= 0) c.roles = [roles[primary]];
  if (c.roles.length > 1) c.tags.push("FLEX");
  delete c.lanes;
}
const list = Object.values(teams).sort((a, b) => a.name.localeCompare(b.name));
const catalog = Object.values(champions).sort(
  (a, b) => b.games + b.bans - a.games - a.bans,
);
function save(folder, series, clubs) {
  const out = "src/data/" + folder;
  const roster = Object.values(players)
    .filter((p) => clubs.some((t) => t.id === p.teamId))
    .sort((a, b) => b.games - a.games);
  const manifest = {
    source: "GRID",
    generatedAt: new Date().toISOString(),
    seriesCount: series.length,
    gamesCount: series.reduce((n, s) => n + s.games.length, 0),
    teamsCount: clubs.length,
    championsCount: catalog.length,
  };
  fs.mkdirSync(out, { recursive: true });
  for (const [key, v] of Object.entries({
    teams: clubs,
    players: roster,
    champions: catalog,
    series_index: series,
    synergies: synergies.slice(0, 300),
    manifest,
  }))
    fs.writeFileSync(out + "/" + key + ".json", JSON.stringify(v));
  console.log(folder, manifest, "player roles", roster.length);
}
index.sort((a, b) => b.date.localeCompare(a.date));
save("generated", index, list);
if (process.argv.includes("--snapshot")) {
  const clubs = list.filter((t) =>
    /^(Cloud9|FlyQuest|Team Liquid|100 Thieves|Shopify|Dignitas|G2 |Fnatic|Karmine Corp$|Movistar|T1$|Gen.G|Hanwha|Dplus|KT |DRX)/.test(
      t.name,
    ),
  );
  const matches = index.filter(
    (s) =>
      !s.incomplete &&
      s.games.length >= 2 &&
      [s.blueTeamId, s.redTeamId].every((id) => clubs.some((t) => t.id === id)),
  );
  save("fallback", matches, clubs);
}

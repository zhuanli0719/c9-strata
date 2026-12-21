export const roles = ["Top", "Jungle", "Mid", "Bot", "Support"];
const keys = {
  Wukong: "MonkeyKing",
  LeBlanc: "Leblanc",
  Fiddlesticks: "Fiddlesticks",
  "K'Sante": "KSante",
  "Kai'Sa": "Kaisa",
  "Cho'Gath": "Chogath",
  "Kha'Zix": "Khazix",
  "Vel'Koz": "Velkoz",
  "Renata Glasc": "Renata",
};
const tags = {
  ENGAGE:
    "Alistar Amumu Ashe Annie Azir Bard Blitzcrank Camille Diana Galio Gnar Gragas Hecarim JarvanIV Kennen Kled Leona Lissandra Malphite Maokai Nautilus Neeko Nocturne Ornn Rakan Rell Sejuani Sion Skarner Vi Wukong Zac",
  FRONTLINE:
    "Aatrox Alistar Amumu Braum Chogath DrMundo Galio Gnar Gragas JarvanIV KSante Leona Malphite Maokai Mordekaiser Nautilus Ornn Poppy Rammus Rell Renekton Sejuani Sett Shen Sion Skarner TahmKench Trundle Udyr Volibear Wukong XinZhao Zac",
  POKE: "Ashe Azir Caitlyn Corki Ezreal Hwei Jayce Jhin Karma Lux Mel Nidalee Varus Viktor Xerath Ziggs Zoe Zyra",
  SCALING:
    "Aphelios AurelionSol Azir Cassiopeia Corki DrMundo Gangplank Gwen Jax Jinx Kaisa Kassadin Kayle Kindred KogMaw Orianna Ornn Ryze Senna Sivir Smolder Tristana Twitch Vayne Veigar Viktor Vladimir Xayah Yone Yunara Zeri",
  DISENGAGE:
    "Bard Braum Gragas Ivern Janna Karma Lulu Milio Nami Poppy Renata Seraphine Soraka TahmKench Taric Thresh Xayah Zilean",
};
export function profile(name) {
  const key = keys[name] ?? name.replace(/[^a-z0-9]/gi, "");
  const has = (s) => s.split(" ").includes(key);
  const damageType = has(
    "Corki Jax Kaisa KogMaw Varus Shyvana Udyr Volibear Yone Zeri Skarner Gnar",
  )
    ? "MIXED"
    : has(
          "Aatrox Ambessa Aphelios Ashe Caitlyn Camille Darius Draven Ezreal Fiora Gangplank Garen Hecarim Irelia JarvanIV Jayce Jhin Jinx KSante Kalista Khazix Kindred Kled LeeSin Lucian MissFortune Naafiri Nasus Nilah Nocturne Olaf Pantheon Pyke Qiyana Quinn RekSai Renekton Riven Senna Sett Sion Sivir Smolder Talon Tristana Trundle Tryndamere Twitch Urgot Vayne Vi Viego Warwick MonkeyKing Xayah XinZhao Yasuo Yorick Yunara Zaahen Zed",
        )
      ? "AD"
      : "AP";
  const labels = Object.keys(tags).filter((k) =>
    has(tags[k].replace("Wukong", "MonkeyKing")),
  );
  return {
    name,
    id: name,
    key,
    roles: [has(tags.FRONTLINE) ? "Top" : damageType === "AP" ? "Mid" : "Bot"],
    damageType,
    tags: labels.length ? labels : ["PICK"],
  };
}

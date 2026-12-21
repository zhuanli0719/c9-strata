import type { Champion } from "../domain/types";
const colors = {
  Top: "#9554b5",
  Jungle: "#13876c",
  Mid: "#365aaf",
  Bot: "#ac454e",
  Support: "#946322",
};
export function Avatar({
  c,
  size = 36,
  eager = false,
}: {
  c: Champion;
  size?: number;
  eager?: boolean;
}) {
  return (
    <span
      className="avatar"
      title={c.name}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 40 40" aria-hidden>
        <rect width="40" height="40" fill={colors[c.roles[0]]} />
        <path d="M0 30L40 6V40H0" fill="#0003" />
        <text
          x="20"
          y="26"
          fill="white"
          fontWeight="700"
          textAnchor="middle"
          fontSize="16"
        >
          {c.name
            .replace(/[^a-zA-Z0-9]/g, "")
            .slice(0, 2)
            .toUpperCase()}
        </text>
      </svg>
      <img
        alt=""
        key={c.key}
        loading={eager ? "eager" : "lazy"}
        onLoad={(e) => e.currentTarget.classList.add("loaded")}
        src={
          "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/champion/" +
          c.key +
          ".png"
        }
        onError={(e) => (e.currentTarget.hidden = true)}
      />
    </span>
  );
}

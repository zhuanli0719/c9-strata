import { Archive, ChartNoAxesCombined, Swords, Layers3 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
const variants = cva("button inline-flex items-center justify-center gap-2", {
  variants: {
    variant: { default: "primary", outline: "secondary", ghost: "ghost" },
    size: { default: "normal", sm: "small" },
  },
  defaultVariants: { variant: "default", size: "default" },
});
export function Button({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof variants>) {
  return (
    <button className={variants({ variant, size, className })} {...props} />
  );
}
export function Layout({
  live,
  gamesCount,
  tab,
  go,
}: {
  live: boolean;
  gamesCount?: number;
  tab: number;
  go: (n: number) => void;
}) {
  const badgeLabel =
    (live ? "GRID LIVE" : "GRID DATA") +
    (gamesCount ? ` · ${gamesCount.toLocaleString("en-US")} GAMES` : "");
  return (
    <header>
      <div className="frame row">
        <div className="brand">
          <span className="brand-mark">
            <Layers3 size={16} strokeWidth={1.5} />
          </span>
          C9 Strata
        </div>
        <nav>
          {[Swords, ChartNoAxesCombined, Archive].map((Icon, i) => (
            <button
              key={i}
              className={tab === i ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon size={17} strokeWidth={1.5} />
              {["Draft War Room", "Macro Scouting", "Series Archive"][i]}
            </button>
          ))}
        </nav>
        <span className="badge green">
          <span className="dot" aria-hidden="true" /> {badgeLabel}
        </span>
      </div>
    </header>
  );
}

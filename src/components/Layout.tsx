import {
  Archive,
  ChartNoAxesCombined,
  Swords,
  Layers3,
  ShieldCheck,
} from "lucide-react";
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
  onPrefetchScouting,
}: {
  live: boolean;
  gamesCount?: number;
  tab: number;
  go: (n: number) => void;
  onPrefetchScouting?: () => void;
}) {
  const badgeLabel =
    (live ? "GRID LIVE" : "GRID DATA") +
    (gamesCount ? ` · ${gamesCount.toLocaleString("en-US")} GAMES` : "");
  const badgeTitle = live
    ? "Status indicator · local live GRID aggregates loaded"
    : "Status indicator · offline GRID aggregate snapshot loaded";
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
          {[Swords, ChartNoAxesCombined, Archive, ShieldCheck].map((Icon, i) => (
            <button
              key={i}
              className={tab === i ? "active" : ""}
              onClick={() => go(i)}
              onMouseEnter={i === 1 ? onPrefetchScouting : undefined}
              onFocus={i === 1 ? onPrefetchScouting : undefined}
            >
              <Icon size={17} strokeWidth={1.5} />
              {[
                "Draft War Room",
                "Macro Scouting",
                "Series Archive",
                "Model & Proof",
              ][i]}
            </button>
          ))}
        </nav>
        <span className="badge green" title={badgeTitle}>
          <span className="dot" aria-hidden="true" /> {badgeLabel}
        </span>
      </div>
    </header>
  );
}

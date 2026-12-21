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
  tab,
  go,
}: {
  live: boolean;
  tab: number;
  go: (n: number) => void;
}) {
  return (
    <header>
      <div className="frame row">
        <div className="brand">
          <Layers3 size={30} />
          C9 <strong>STRATA</strong>
        </div>
        <nav>
          {[Swords, ChartNoAxesCombined, Archive].map((Icon, i) => (
            <button
              key={i}
              className={tab === i ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon size={17} />
              {["Draft War Room", "Macro Scouting", "Series Archive"][i]}
            </button>
          ))}
        </nav>
        <span className={"badge " + (live ? "green" : "amber")}>
          ● {live ? "GRID LIVE" : "DEMO SNAPSHOT"}
        </span>
      </div>
    </header>
  );
}

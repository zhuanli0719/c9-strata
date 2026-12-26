import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Copy,
  Undo2,
  RotateCcw,
  GitBranch,
  Link2,
  Printer,
  Search,
  Crosshair,
  ShieldBan,
  LockKeyhole,
  Check,
  ChevronRight,
  NotebookPen,
  Play,
  Radar,
  FastForward,
  X,
  Zap,
} from "lucide-react";
import {
  sides,
  roles,
  type Data,
  type Draft,
  type Role,
  type Rule,
  type Side,
} from "../domain/types";
import {
  apply,
  attrition,
  compMatchup,
  compProfile,
  complete,
  draftMomentum,
  flexAlerts,
  fresh,
  locks,
  opponentLockRead,
  other,
  over,
  pinch,
  planConflicts,
  sequence,
  showcaseSeries,
  undo,
  wins,
} from "../domain/draftEngine";
import {
  autoFill,
  huddleBrief,
  recommendWithLookahead,
} from "../domain/recommender";
import { download, encodeDraft } from "../domain/exporter";
import { pct } from "../domain/scouting";
import { Avatar } from "./ChampionAvatar";
import { Button } from "./Layout";
function Timer() {
  const [on, toggle] = useState(
      () => sessionStorage.getItem("strata:timer") === "on",
    ),
    [seconds, tick] = useState(30);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => tick((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, [on]);
  return (
    <button
      className={on && seconds <= 5 ? "amber" : ""}
      aria-label="Draft timer"
      aria-pressed={on}
      onClick={() => {
        sessionStorage.setItem("strata:timer", on ? "off" : "on");
        toggle(!on);
        tick(30);
      }}
    >
      {on ? "0:" + String(seconds).padStart(2, "0") : "Timer off"}
    </button>
  );
}
const labels = [
  "Pool pinch / meta",
  "Comp balance",
  "Synergy / counter",
  "Side / team fit",
];
export function DraftBoard({
  data,
  d,
  set,
  onOpenScouting,
}: {
  data: Data;
  d: Draft;
  set: (v: Draft) => void;
  onOpenScouting?: () => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [hoveredChampId, hover] = useState<string | null>(null);
  const [toast, notify] = useState<{ message: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => notify(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const [query, search] = useState(""),
    [role, filter] = useState("All"),
    [pinchFilter, setPinchFilter] = useState<Role | null>(null),
    [showHuddle, setShowHuddle] = useState(false),
    [winner, choose] = useState<Side>("blue"),
    [planGame, setPlanGame] = useState<number>(() =>
      Math.min(d.format, d.history.length + 2),
    ),
    [planChamp, setPlanChamp] = useState<string>("");
  const key = "strata:v1:" + data.live;
  const [branches, save] = useState<Draft[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const [compare, select] = useState<number[]>([]),
    [error, report] = useState("");
  const n = d.moves.length,
    done = over(d),
    step = done ? undefined : sequence[n],
    active = step?.side ?? "blue",
    blocked = locks(d, active),
    enemySide: Side = d.blueTeamId === d.ourTeamId ? "red" : "blue",
    attritionMap = attrition(d, data),
    enemyPinchRow = pinchFilter
      ? attritionMap[enemySide].find((r) => r.role === pinchFilter)
      : undefined,
    showcase = showcaseSeries(data),
    matchup = compMatchup(d, data),
    momentum = useMemo(() => draftMomentum(d, data), [d, data]),
    conflicts = useMemo(() => planConflicts(d), [d]),
    sortedChamps = useMemo(
      () => [...data.champions].sort((a, b) => a.name.localeCompare(b.name)),
      [data.champions],
    ),
    enemyFlex = flexAlerts(d, data, enemySide),
    lockRead = useMemo(() => opponentLockRead(d, data), [d, data]),
    huddle =
      showHuddle && d.history.length >= 1 && !done
        ? huddleBrief(d, data)
        : null;
  const team = (id: string) => data.teams.find((t) => t.id === id)!;
  const icon = (id: string, size = 36, eager = false) => {
    const c = data.champions.find((c) => c.id === id);
    return c ? <Avatar key={id} c={c} size={size} eager={eager} /> : null;
  };
  const pool = data.champions.filter(
    (c) =>
      (!enemyPinchRow || enemyPinchRow.remaining.includes(c.id)) &&
      (role === "All" || c.roles.some((r) => r === role)) &&
      c.name.toLowerCase().includes(query.toLowerCase()),
  );
  const roleShort = (r: Role) =>
    r === "Support" ? "Sup" : r === "Jungle" ? "Jg" : r;
  const act = (id: string) => {
    set(apply(d, id));
    search("");
  };
  const recommendations = useMemo(
    () => recommendWithLookahead(d, data),
    [d, data],
  );
  const champ = pool.find((c) => c.id === hoveredChampId);
  const intel = champ
    ? [
        champ.name,
        champ.roles.join("/"),
        champ.damageType,
        `${champ.games + champ.bans} P/B`,
        `B ${pct(champ.blueWins, champ.blueGames)}% / R ${pct(champ.redWins, champ.redGames)}%`,
        `FP1 ${champ.firstPickCount ?? 0}`,
        `R5 ${champ.lastPickCount ?? 0}`,
        ...sides.flatMap((side) =>
          data.players
            .filter((p) => p.teamId === d[`${side}TeamId`])
            .flatMap((p) =>
              p.championPool
                .filter(
                  (entry) => entry.championId === champ.id && entry.games > 0,
                )
                .map(
                  (entry) =>
                    `${side === "blue" ? "B" : "R"} Played by ${p.name} ${pct(entry.wins, entry.games)}%`,
                ),
            ),
        ),
      ].join(" · ")
    : "Hover any champion to inspect GRID presence, side WR & roster mastery.";
  function launch() {
    if (!showcase) return;
    set(showcase);
    notify({ message: "C9 vs FLY G5 (2–2) loaded" });
    isolate(null);
    setShowHuddle(false);
  }
  async function share() {
    window.history.replaceState(null, "", "#" + encodeDraft(d));
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // The address bar still holds the shareable link.
    }
    notify({ message: "Shareable draft link copied" });
  }
  function isolate(lane: Role | null) {
    filter("All");
    search("");
    setPinchFilter(lane);
  }
  async function copyHuddle() {
    if (!huddle) return;
    const lanes = huddle.pinchedRoles.length
      ? huddle.pinchedRoles
          .map(
            (r) =>
              `${roleShort(r.role)} · ${r.playerName} (${r.remaining.length} left)`,
          )
          .join(", ")
      : "All enemy lanes deep (5+ comfort left)";
    const actions = huddle.topBans
      .map(
        (b) => `${b.champion} (${b.score}${b.callout ? ` · ${b.callout}` : ""})`,
      )
      .join(", ");
    const md = [
      `**C9 Strata · G${huddle.gameNumber} 5-Min Huddle (${team(d.blueTeamId).shortName} vs ${team(d.redTeamId).shortName})**`,
      `- **Recommended Side:** ${huddle.recommendedSide.toUpperCase()} (+${huddle.sideEdgePp} pp edge)`,
      `- **Fearless Locks:** ${huddle.lockedCount}`,
      `- **Enemy Pressure Lanes:** ${lanes}`,
      `- **Opening Target Actions:** ${actions}`,
    ].join("\n");
    try {
      await navigator.clipboard?.writeText(md);
    } catch {
      // Clipboard may be blocked in headless or non-HTTPS contexts.
    }
    notify({ message: "Discord Huddle copied" });
  }
  function swapSides() {
    set({ ...d, blueTeamId: d.redTeamId, redTeamId: d.blueTeamId });
    notify({ message: "Sides swapped" });
  }
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (e.isComposing || e.defaultPrevented) return;
      if (e.key === "Escape") {
        isolate(null);
        setShowHuddle(false);
        searchRef.current?.blur();
        return;
      }
      if (
        e.target instanceof Element &&
        e.target.closest("input,textarea,select,[contenteditable]")
      )
        return;
      if (e.altKey || e.shiftKey || e.repeat) return;
      if (e.key.toLowerCase() === "z" && n > 0) {
        e.preventDefault();
        set(undo(d));
      } else if (!e.ctrlKey && !e.metaKey) {
        if (e.key === "/") {
          e.preventDefault();
          searchRef.current?.focus();
        } else if (step && !done && /^[1-5]$/.test(e.key)) {
          const item = recommendations[Number(e.key) - 1];
          if (item) act(item.c.id);
        }
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  function store(list: Draft[], message?: string) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
      save(list);
      select([]);
      report("");
      if (message) notify({ message });
    } catch {
      report("Storage full or blocked. Export JSON to keep the draft.");
    }
  }
  const editable = !n && !d.history.length;
  return (
    <>
      <div aria-live="polite" role="status">
        {toast && <div className="toast">{toast.message}</div>}
      </div>
      <div className="row toolbar">
        <h1>
          Fearless Draft <span>War Room</span>
        </h1>
        <select
          aria-label="Format"
          disabled={!editable}
          title={editable ? "Select series format" : "Locked once draft starts"}
          value={d.format}
          onChange={(e) => set({ ...d, format: +e.target.value as 3 | 5 })}
        >
          <option value={3}>BO3</option>
          <option value={5}>BO5</option>
        </select>
        <select
          aria-label="Ruleset"
          disabled={!!n || done}
          title={
            !!n || done
              ? "Reset current game to change ruleset"
              : "Select draft ruleset"
          }
          value={d.rule}
          onChange={(e) => set({ ...d, rule: e.target.value as Rule })}
        >
          {["Hard Fearless", "Soft Fearless", "Standard"].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <Button
          variant="outline"
          disabled={!!n || done}
          title={
            !!n || done
              ? "Reset current game before swapping sides"
              : "Swap Blue and Red sides"
          }
          onClick={swapSides}
        >
          <ArrowLeftRight />
          Swap Sides
        </Button>
        {showcase && (
          <Button variant="outline" className="showcase-btn" onClick={launch}>
            <Play />
            C9 vs FLY G5 (2–2)
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={() => {
            if (editable || confirm("Clear series history and notes?")) {
              set({
                ...fresh(d.blueTeamId, d.redTeamId),
                format: d.format,
                rule: d.rule,
              });
              setPinchFilter(null);
              setShowHuddle(false);
            }
          }}
        >
          New Series
        </Button>
      </div>
      <div className="panel timeline row">
        <b className="blue score-side">
          {team(d.blueTeamId).shortName} <span>{wins(d, "blue")}</span>
        </b>
        <span>:</span>
        <b className="red score-side">
          <span>{wins(d, "red")}</span> {team(d.redTeamId).shortName}
        </b>
        {Array.from({ length: d.format }, (_, i) => {
          const g = d.history[i];
          return (
            <button
              key={i}
              className={i === d.history.length && !done ? "current" : ""}
              disabled={!g && i !== d.history.length}
              title={
                g
                  ? `Click to replay from G${i + 1}`
                  : i === d.history.length && !done
                    ? `Current live game (G${i + 1})`
                    : `Complete G${i} to unlock G${i + 1}`
              }
              onClick={() => {
                if (
                  g &&
                  confirm(
                    "Replay from G" +
                      (i + 1) +
                      "? Later games will be removed.",
                  )
                )
                  set({
                    ...d,
                    blueTeamId: g.blueTeamId,
                    redTeamId: g.redTeamId,
                    history: d.history.slice(0, i),
                    moves: [],
                  });
              }}
            >
              G{i + 1}{" "}
              {g ? (
                <>
                  <span className={g.winnerSide}>
                    {team(g[`${g.winnerSide}TeamId`]).shortName} W
                  </span>
                  <span className="stack">
                    {[...g.bluePicks, ...g.redPicks].map((c) => icon(c, 15))}
                  </span>
                </>
              ) : i === d.history.length && !done ? (
                " / LIVE"
              ) : (
                ""
              )}
            </button>
          );
        })}
        <div className="row ml-auto">
          {d.history.length >= 1 && !done && (
            <Button
              variant="outline"
              className="huddle-btn"
              onClick={() => setShowHuddle((v) => !v)}
            >
              <Zap />
              Huddle Brief
            </Button>
          )}
          <Button
            variant="outline"
            disabled={done || n >= 20}
            onClick={() => {
              const filled = autoFill(d, data);
              set(filled);
              if (filled.moves.length === 20)
                notify({ message: "Auto-Fill completed (20/20)" });
            }}
          >
            <FastForward />
            Auto-Fill
          </Button>
          <Button
            variant="ghost"
            disabled={!n}
            title={n ? "Undo last pick/ban (Z)" : "Make a pick or ban first"}
            onClick={() => set(undo(d))}
          >
            <Undo2 />
            Undo
          </Button>
          <Button
            variant="ghost"
            disabled={!n}
            title={
              n ? "Clear all moves in this game" : "No moves to reset yet"
            }
            onClick={() => set(undo(d, 0))}
          >
            <RotateCcw />
            Reset Game
          </Button>
        </div>
      </div>
      <div className={"turn row " + active}>
        {step ? (
          <>
            <ShieldBan />
            <b>
              {active.toUpperCase()} SIDE /{" "}
              {step.kind === "Bans" ? "BAN" : "PICK"} {step.label}
            </b>
            <span>
              Phase {step.phase} · Step {n + 1} / 20
            </span>
          </>
        ) : done ? (
          <b>
            Series complete ·{" "}
            {
              team(
                wins(d, "blue") > wins(d, "red") ? d.blueTeamId : d.redTeamId,
              ).name
            }{" "}
            wins
          </b>
        ) : (
          <>
            <select
              aria-label="Winner"
              value={winner}
              onChange={(e) => choose(e.target.value as Side)}
            >
              <option value="blue">Blue wins</option>
              <option value="red">Red wins</option>
            </select>
            <Button
              onClick={() => {
                const next = complete(d, winner);
                set(next);
                if (!over(next)) setShowHuddle(true);
              }}
            >
              Complete Game & Advance <ChevronRight />
            </Button>
          </>
        )}
        {step && <Timer key={n} />}
        <div className="track">
          {sequence.map((x, i) => (
            <button
              key={i}
              title={"Jump to step " + (i + 1) + " · " + x.kind + " " + x.label}
              disabled={i >= n}
              className={x.side + (i === n && !done ? " now" : "")}
              onClick={() => set(undo(d, i))}
            >
              {d.moves[i] ? <Check /> : x.label}
            </button>
          ))}
        </div>
      </div>
      {pinch(d, data.players, enemySide)
        .filter((r) => r.alert && !done)
        .map((r) => (
          <p className="warning" key={r.role}>
            Enemy {r.role} Pool Pinched: {r.left.length} comfort picks left ·{" "}
            {r.left.join(", ") || "None"}
          </p>
        ))}
      {enemyFlex.length > 0 && !done && (
        <div className="flex-radar">
          <Radar strokeWidth={1.5} size={15} />
          <b>Enemy Flex Radar:</b>
          {enemyFlex.map((f) => (
            <span key={f.championId}>
              {f.championId} ({f.roles.map(roleShort).join("/")})
            </span>
          ))}
        </div>
      )}
      {huddle && (
        <section className="panel huddle-card" aria-label="Between-game huddle">
          <div className="row huddle-head">
            <h2>
              <Zap />
              Between-Game 5-Min Huddle · G{huddle.gameNumber}
            </h2>
            <span className="badge amber">
              {huddle.lockedCount} Fearless Locks
            </span>
            <Button variant="outline" size="sm" onClick={copyHuddle}>
              <Copy />
              Copy Discord Huddle
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!!n}
              onClick={swapSides}
            >
              <ArrowLeftRight />
              Swap Sides
            </Button>
            <Button size="sm" onClick={() => setShowHuddle(false)}>
              Start G{huddle.gameNumber}
            </Button>
          </div>
          <div className="huddle-grid">
            <div className="huddle-box">
              <small>Recommended Side</small>
              <strong className={huddle.recommendedSide}>
                {huddle.recommendedSide.toUpperCase()} SIDE · +
                {huddle.sideEdgePp} pp edge
              </strong>
              <span>Based on historical team side win-rate delta.</span>
            </div>
            <div className="huddle-box">
              <small>Enemy Pressure Lanes</small>
              <div className="huddle-chips">
                {huddle.pinchedRoles.map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => isolate(r.role)}
                  >
                    {roleShort(r.role)} · {r.playerName} ({r.remaining.length}{" "}
                    left)
                  </button>
                ))}
              </div>
              <span>
                {huddle.pinchedRoles.length
                  ? "Click a lane to isolate remaining comfort picks."
                  : "All enemy lanes deep (5+ comfort left)"}
              </span>
            </div>
            <div className="huddle-box">
              <small>Opening Target Actions</small>
              <div className="huddle-chips">
                {huddle.topBans.map((b) => {
                  const unavailable =
                    !step ||
                    done ||
                    blocked.has(b.champion) ||
                    d.moves.includes(b.champion);
                  return (
                    <span
                      key={b.champion}
                      onClick={
                        unavailable
                          ? () =>
                              notify({ message: b.champion + " unavailable" })
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        className="huddle-ban"
                        disabled={unavailable}
                        onClick={() => {
                          act(b.champion);
                          notify({ message: "Applied " + b.champion });
                        }}
                      >
                        {b.champion} <em>{b.score}</em>
                        {b.callout ? ` · ${b.callout}` : ""}
                      </button>
                    </span>
                  );
                })}
              </div>
              <span>Top deterministic actions for the current board.</span>
            </div>
          </div>
        </section>
      )}
      {matchup && (
        <section
          className="panel matchup-bar"
          aria-label="Win-condition matchup"
        >
          <div className="row matchup-head">
            <b className="blue">
              {matchup.blueArchetype} ({matchup.blueScore}%)
            </b>
            <span className="badge">{matchup.window}</span>
            <b className="red">
              ({matchup.redScore}%) {matchup.redArchetype}
            </b>
          </div>
          <div className="matchup-track">
            <span
              className="matchup-fill"
              style={{ width: matchup.blueScore + "%" }}
            />
          </div>
          <small className="matchup-verdict">{matchup.verdict}</small>
          {momentum.length > 0 && (() => {
            const last = momentum[momentum.length - 1];
            const pts = [
              `0,14`,
              ...momentum.map(
                (pt) =>
                  `${((pt.step / 20) * 200).toFixed(1)},${(28 - (pt.blueScore / 100) * 28).toFixed(1)}`,
              ),
            ].join(" ");
            const lx = ((last.step / 20) * 200).toFixed(1);
            const ly = (28 - (last.blueScore / 100) * 28).toFixed(1);
            const deltaLabel =
              last.delta === 0
                ? "Even"
                : `${last.delta > 0 ? "+" : ""}${last.delta}`;
            return (
              <div className="momentum-row" aria-label="Draft momentum">
                <span className="momentum-label">
                  Momentum ({momentum.length}/20)
                </span>
                <svg
                  className="momentum-spark"
                  viewBox="0 0 200 28"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <line
                    x1="0"
                    y1="14"
                    x2="200"
                    y2="14"
                    stroke="rgba(255,255,255,0.14)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <polyline
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                    points={pts}
                  />
                  <circle
                    cx={lx}
                    cy={ly}
                    r="2.6"
                    fill={last.blueScore >= 50 ? "#60A5FA" : "#F87171"}
                  />
                </svg>
                <span
                  className={
                    "momentum-delta " +
                    (last.delta > 0 ? "blue" : last.delta < 0 ? "red" : "")
                  }
                >
                  Last {last.label}: {deltaLabel}
                </span>
              </div>
            );
          })()}
        </section>
      )}
      {editable && !done && showcase && (
        <div className="panel row quickstart-strip">
          <b>Start with a real 40-lock LCS Playoffs Game 5</b>
          <Button size="sm" onClick={launch}>
            <Play />
            Launch C9 vs FLY G5
          </Button>
          {onOpenScouting && (
            <Button size="sm" variant="outline" onClick={onOpenScouting}>
              <Radar />
              Inspect Rift Map
            </Button>
          )}
        </div>
      )}
      {lockRead && !done && (
        <div className="panel lock-read" aria-label="Opponent pick read">
          {icon(lockRead.championId, 28, true)}
          <div className="lock-read-body">
            <div className="row lock-read-head">
              <b>Opponent Read: {lockRead.championId}</b>
              <span
                className={
                  "badge " +
                  (lockRead.verdict === "TRUE ROSTER FLEX"
                    ? "amber"
                    : lockRead.verdict === "POCKET PICK"
                      ? "red"
                      : lockRead.verdict === "META REACH"
                        ? "blue"
                        : "")
                }
              >
                {lockRead.verdict}
              </span>
            </div>
            <small>{lockRead.detail}</small>
          </div>
          {lockRead.counters.length > 0 && (
            <div className="lock-read-counters">
              {lockRead.counters.map((c) => {
                const canApply =
                  !!step &&
                  step.side !== enemySide &&
                  step.kind === "Picks" &&
                  !blocked.has(c.championId) &&
                  !d.moves.includes(c.championId);
                return (
                  <button
                    key={c.championId}
                    type="button"
                    disabled={!canApply}
                    title={
                      canApply
                        ? `Apply counter pick ${c.championId}`
                        : `Historical counter vs ${lockRead.championId} (${c.wr}% WR)`
                    }
                    onClick={() => act(c.championId)}
                  >
                    Counter: {c.championId} <em>{c.wr}%</em>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      <div className="workspace">
        <div className="squads">
          {sides.map((s) => {
            const comp = compProfile(d, data, s);
            const totalDmg = Math.max(1, comp.count);
            return (
              <section key={s} className={"panel squad " + s}>
                <div className="eyebrow">
                  <span className="dot" aria-hidden="true" /> {s} side
                </div>
                <select
                  aria-label={s + " team"}
                  value={d[`${s}TeamId`]}
                  disabled={!editable}
                  onChange={(e) =>
                    set({
                      ...d,
                      [s + "TeamId"]: e.target.value,
                      ourTeamId:
                        d.ourTeamId === d[`${s}TeamId`]
                          ? e.target.value
                          : d.ourTeamId,
                    })
                  }
                >
                  {data.teams
                    .filter((t) => t.id !== d[`${other(s)}TeamId`])
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
                {(["Bans", "Picks"] as const).map((k) => (
                  <div key={k}>
                    <h3>{k}</h3>
                    <div className={k}>
                      {sequence.map((x, i) => {
                        if (x.side !== s || x.kind !== k) return null;
                        const id = d.moves[i];
                        return (
                          <button
                            className={step === x ? "current" : ""}
                            key={i}
                            disabled={!id}
                            title={
                              id
                                ? "Rewind to " + x.label
                                : `${x.label} · pick a champion from the pool`
                            }
                            onClick={() => set(undo(d, i))}
                          >
                            {id ? (
                              icon(id, k === "Bans" ? 26 : 39, true)
                            ) : (
                              <small>{x.label}</small>
                            )}
                            {k === "Picks" &&
                              (() => {
                                const pickedChamp = id
                                  ? data.champions.find((c) => c.id === id)
                                  : undefined;
                                return (
                                  <span className="pick-label">
                                    <span>
                                      {id ||
                                        (step === x ? "On clock" : "Open slot")}
                                    </span>
                                    {pickedChamp &&
                                      pickedChamp.roles.length > 1 && (
                                        <em className="flex-pill">
                                          FLEX{" "}
                                          {pickedChamp.roles
                                            .slice(0, 2)
                                            .map(roleShort)
                                            .join("/")}
                                        </em>
                                      )}
                                  </span>
                                );
                              })()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="comp-strip" aria-label={s + " comp telemetry"}>
                  <div className="comp-head">
                    <b>{comp.archetype}</b>
                    <span>
                      {comp.count
                        ? `${comp.ad} AD · ${comp.ap} AP${
                            comp.mixed ? ` · ${comp.mixed} MIX` : ""
                          }`
                        : "No picks yet"}
                    </span>
                  </div>
                  <div className="dmg-bar">
                    {comp.count > 0 ? (
                      <>
                        {comp.ad > 0 && (
                          <span
                            className="dmg-ad"
                            style={{ width: (comp.ad * 100) / totalDmg + "%" }}
                          />
                        )}
                        {comp.ap > 0 && (
                          <span
                            className="dmg-ap"
                            style={{ width: (comp.ap * 100) / totalDmg + "%" }}
                          />
                        )}
                        {comp.mixed > 0 && (
                          <span
                            className="dmg-mix"
                            style={{
                              width: (comp.mixed * 100) / totalDmg + "%",
                            }}
                          />
                        )}
                      </>
                    ) : (
                      <span className="dmg-empty" />
                    )}
                  </div>
                  <div className="comp-tags">
                    {(
                      [
                        ["ENG", comp.tags.ENGAGE],
                        ["FRONT", comp.tags.FRONTLINE],
                        ["SCALE", comp.tags.SCALING],
                        ["DIS", comp.tags.DISENGAGE],
                      ] as const
                    ).map(([label, activeTag]) => (
                      <span
                        key={label}
                        className={activeTag ? "tag-on" : "tag-off"}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                  {comp.warnings.length > 0 && (
                    <div className="comp-warns">
                      {comp.warnings.map((w) => (
                        <span key={w}>{w}</span>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
          <div className="panel lock">
            <h3>
              <LockKeyhole />
              Fearless Lockout · {active} · {blocked.size}
            </h3>
            {blocked.size ? (
              [...blocked].map((c) => icon(c, 23))
            ) : (
              <span>
                {d.rule === "Standard"
                  ? "Standard · no cross-game locks"
                  : "Completed picks lock here next game."}
              </span>
            )}
          </div>
          <div className="panel attrition">
            <h3>
              5-Role Fearless Attrition ·{" "}
              <small>click a role to isolate enemy comfort</small>
            </h3>
            <div className="attrition-grid">
              {roles.map((r, i) => {
                const blueRow = attritionMap.blue[i];
                const redRow = attritionMap.red[i];
                const targetRow = enemySide === "blue" ? blueRow : redRow;
                const isSelected = pinchFilter === r;
                return (
                  <button
                    key={r}
                    type="button"
                    className={"attr-card" + (isSelected ? " attr-active" : "")}
                    aria-pressed={isSelected}
                    title={`Filter enemy ${r} comfort picks (${targetRow.playerName}: ${targetRow.remaining.length} left)`}
                    onClick={() => isolate(isSelected ? null : r)}
                  >
                    <div className="attr-role">
                      <b>{roleShort(r)}</b>
                      <em className={targetRow.status}>{targetRow.status}</em>
                    </div>
                    <div className="attr-row blue">
                      <span>B</span>
                      <strong>{blueRow.remaining.length}</strong>
                      <small>/{blueRow.totalComfort}</small>
                    </div>
                    <div className="attr-row red">
                      <span>R</span>
                      <strong>{redRow.remaining.length}</strong>
                      <small>/{redRow.totalComfort}</small>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <section className="panel catalog">
          <h2>
            Champion Pool <small>{pool.length}</small>
          </h2>
          <label className="row field">
            <Search />
            <input
              ref={searchRef}
              placeholder="Search champions…"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="filters">
            {["All", ...roles].map((r, i) => (
              <button
                key={r}
                className={r === role ? "active" : ""}
                onClick={() => filter(r)}
              >
                {["All", "Top", "Jg", "Mid", "Bot", "Sup"][i]}
              </button>
            ))}
          </div>
          {enemyPinchRow && (
            <button
              type="button"
              className="pinch-chip"
              onClick={() => setPinchFilter(null)}
            >
              Showing enemy {enemyPinchRow.role} comfort (
              {enemyPinchRow.remaining.length}) · {enemyPinchRow.playerName}{" "}
              <X strokeWidth={1.5} size={13} />
            </button>
          )}
          <div className="pool">
            {pool.map((c) => (
              <button
                key={c.id}
                aria-describedby={
                  champ?.id === c.id ? "champ-intel" : undefined
                }
                title={
                  champ?.id === c.id ? intel + "\n" + c.tags.join(" ") : c.name
                }
                onMouseEnter={() => hover(c.id)}
                onFocus={() => hover(c.id)}
                onMouseLeave={() => hover(null)}
                onBlur={() => hover(null)}
                disabled={!step || blocked.has(c.id) || d.moves.includes(c.id)}
                onClick={() => act(c.id)}
              >
                <Avatar c={c} size={47} />
                <span>{c.name}</span>
                {blocked.has(c.id) && <em>FEARLESS</em>}
              </button>
            ))}
          </div>
          {!pool.length && (
            <button
              onClick={() => {
                search("");
                filter("All");
                setPinchFilter(null);
              }}
            >
              No matching champions · Clear filters
            </button>
          )}
          <div id="champ-intel" className="champ-intel" title={intel}>
            {intel}
          </div>
          <div className="shortcut-hint">
            Shortcuts: <kbd className="kbd">/</kbd> Search ·{" "}
            <kbd className="kbd">1–5</kbd> Quick Apply ·{" "}
            <kbd className="kbd">Z</kbd> Undo · <kbd className="kbd">Esc</kbd>{" "}
            Clear
          </div>
        </section>
        <section className="panel rec">
          <h2>
            <Crosshair />
            Draft Recommendations <small>2-ply top 5</small>
          </h2>
          {recommendations.map(
            ({ c, factors, score, callout, reason, reply }, idx) => (
              <article key={c.id}>
                <div className="row rec-head">
                  {icon(c.id, 32, true)}
                  <div className="rec-title">
                    <b>{c.name}</b>
                    {callout && <span className="callout">{callout}</span>}
                  </div>
                  <strong>{score}</strong>
                  <Button size="sm" onClick={() => act(c.id)}>
                    Apply{" "}
                    <kbd aria-hidden="true" className="kbd">
                      {idx + 1}
                    </kbd>
                  </Button>
                </div>
                <div className="factors">
                  {factors.map((v, i) => (
                    <div key={i} title={labels[i] + ": " + v}>
                      {labels[i]} <span>{v}</span>
                      <div>
                        <i style={{ width: v + "%" }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rec-reason" title={reason}>
                  {reason}
                </div>
                {reply && (
                  <div className="lookahead">
                    Next reply →{" "}
                    <span className={reply.side}>
                      {reply.side.toUpperCase()}{" "}
                      {reply.kind === "Bans" ? "BAN" : "PICK"} {reply.champion}
                    </span>{" "}
                    <small>({reply.score})</small>
                  </div>
                )}
              </article>
            ),
          )}
          {!step && (
            <p>
              {done
                ? "Start a new series to scout the opener."
                : "Select the winner above to calculate the next opener."}
            </p>
          )}
        </section>
      </div>
      <section className="panel notes">
        <div className="row">
          <h2>
            <NotebookPen />
            Coach Notes
          </h2>
          <Button
            onClick={() =>
              store([structuredClone(d), ...branches], "Branch saved")
            }
          >
            <GitBranch />
            Save Branch
          </Button>
          <Button variant="outline" onClick={share}>
            <Link2 />
            Share Link
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              download(d, data);
              notify({ message: "Exported Markdown" });
            }}
          >
            Markdown
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              download(d, data, true);
              notify({ message: "Exported JSON" });
            }}
          >
            JSON
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer />
            Coach Sheet
          </Button>
        </div>
        <div className="blueprint-strip" aria-label="Series blueprint">
          <div className="row blueprint-head">
            <b>Series Blueprint (G1–G{d.format})</b>
            <span
              className={
                "badge " + (conflicts.length > 0 ? "amber" : "green")
              }
            >
              {conflicts.length === 0
                ? "0 conflicts"
                : `${conflicts.length} conflict${conflicts.length === 1 ? "" : "s"}`}
            </span>
            <div className="blueprint-add">
              <select
                aria-label="Blueprint game"
                value={Math.min(planGame, d.format)}
                onChange={(e) => setPlanGame(Number(e.target.value))}
              >
                {Array.from({ length: d.format }, (_, i) => i + 1).map((g) => (
                  <option key={g} value={g}>
                    G{g}
                  </option>
                ))}
              </select>
              <select
                aria-label="Blueprint champion"
                value={planChamp}
                onChange={(e) => setPlanChamp(e.target.value)}
              >
                <option value="">Reserve champion…</option>
                {sortedChamps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                variant="outline"
                disabled={!planChamp}
                onClick={() => {
                  const targetGame = Math.min(planGame, d.format);
                  const cur = d.plan?.[targetGame] ?? [];
                  if (cur.includes(planChamp)) {
                    notify({
                      message: `${planChamp} already in G${targetGame}`,
                    });
                    return;
                  }
                  set({
                    ...d,
                    plan: {
                      ...d.plan,
                      [targetGame]: [...cur, planChamp],
                    },
                  });
                  setPlanChamp("");
                  notify({
                    message: `Reserved ${planChamp} for G${targetGame}`,
                  });
                }}
              >
                Reserve
              </Button>
            </div>
          </div>
          <div className="blueprint-slots">
            {Array.from({ length: d.format }, (_, i) => i + 1).map((g) => {
              const list = d.plan?.[g] ?? [];
              return (
                <div className="blueprint-slot" key={g}>
                  <small>G{g}</small>
                  <div className="blueprint-chips">
                    {list.length ? (
                      list.map((id) => {
                        const hit = conflicts.find(
                          (c) => c.gameNumber === g && c.championId === id,
                        );
                        return (
                          <span
                            key={id}
                            className={
                              "blueprint-chip" +
                              (hit ? " blueprint-chip-conflict" : "")
                            }
                            title={hit ? hit.detail : `Planned for G${g}`}
                          >
                            {id}
                            {hit && (
                              <em className="blueprint-conflict">
                                {hit.kind === "BURNED"
                                  ? hit.detail.toUpperCase()
                                  : hit.kind === "ACTIVE"
                                    ? "USED NOW"
                                    : "DUP"}
                              </em>
                            )}
                            <button
                              type="button"
                              aria-label={`Remove ${id} from G${g}`}
                              onClick={() => {
                                const nextList = list.filter((x) => x !== id);
                                const nextPlan = { ...d.plan };
                                if (nextList.length) nextPlan[g] = nextList;
                                else delete nextPlan[g];
                                set({
                                  ...d,
                                  plan: Object.keys(nextPlan).length
                                    ? nextPlan
                                    : undefined,
                                });
                              }}
                            >
                              <X size={11} strokeWidth={1.75} />
                            </button>
                          </span>
                        );
                      })
                    ) : (
                      <span className="muted-sm">Open</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <textarea
          value={d.note}
          placeholder="Record a flex, a target ban or the next rotation…"
          onChange={(e) => set({ ...d, note: e.target.value })}
        />
        <p className="amber">{error}</p>
        {!!branches.length && <h3>What-if branches · Select two to compare</h3>}
        {branches.map((v, i) => (
          <div className="row branch" key={i}>
            <input
              type="checkbox"
              aria-label={"Compare " + i}
              checked={compare.includes(i)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...compare.slice(-1), i]
                    : compare.filter((x) => x !== i),
                )
              }
            />
            #{branches.length - i} · {team(v.blueTeamId).shortName} vs{" "}
            {team(v.redTeamId).shortName} · G{v.history.length + 1} ·{" "}
            {v.moves.length}/20 · {v.rule}
            <Button
              variant="outline"
              onClick={() => {
                set(v);
                notify({ message: "Branch restored" });
              }}
            >
              Restore
            </Button>
            <Button
              variant="ghost"
              onClick={() => store(branches.filter((_, j) => j !== i))}
            >
              Remove
            </Button>
          </div>
        ))}
        <div className="comparison">
          {compare.map((i) => {
            const v = branches[i];
            return (
              <article key={i}>
                <h2>
                  #{branches.length - i} · BO{v.format} · {v.rule}
                </h2>
                {v.history.map((g) => (
                  <p key={g.gameNumber}>
                    G{g.gameNumber} · {g.winnerSide} W ·{" "}
                    {[...g.bluePicks, ...g.redPicks].join(", ")}
                  </p>
                ))}
                {v.moves.map((c, j) => (
                  <p key={j} className={sequence[j].side}>
                    {sequence[j].label} {sequence[j].kind} · {c}
                  </p>
                ))}
                <p>{v.note}</p>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

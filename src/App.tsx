import { useState, lazy } from "react";
import { Layout } from "./components/Layout";
import { DraftBoard } from "./components/DraftBoard";
const ScoutingView = lazy(() =>
  import("./components/ScoutingView").then((m) => ({
    default: m.ScoutingView,
  })),
);
import { ArchiveView } from "./components/ArchiveView";
import { fresh } from "./domain/draftEngine";
import type { Data } from "./domain/types";
import { dossier } from "./domain/exporter";
export default function App({ data }: { data: Data }) {
  const [tab, go] = useState(0);
  const [d, set] = useState(() =>
    fresh(
      data.teams.find((t) => t.shortName === "C9")!.id,
      data.teams.find((t) => t.name === "FlyQuest")!.id,
    ),
  );
  const [pair, pick] = useState([d.blueTeamId, d.redTeamId]);
  return (
    <>
      <Layout
        tab={tab}
        go={go}
        live={data.live}
        gamesCount={data.manifest?.gamesCount}
      />
      <main className="frame">
        <div key={tab} className="view-stage">
          {tab === 0 ? (
            <DraftBoard
              data={data}
              d={d}
              set={(next) => {
                set(next);
                pick(
                  next.blueTeamId === next.ourTeamId
                    ? [next.blueTeamId, next.redTeamId]
                    : [next.redTeamId, next.blueTeamId],
                );
              }}
            />
          ) : tab === 1 ? (
            <ScoutingView data={data} pair={pair} pick={pick} />
          ) : (
            <ArchiveView
              data={data}
              open={(next) => {
                set(next);
                pick([next.blueTeamId, next.redTeamId]);
                go(0);
                window.scrollTo(0, 0);
              }}
            />
          )}
        </div>
      </main>
      <pre className="print">{dossier(d, data)}</pre>
    </>
  );
}

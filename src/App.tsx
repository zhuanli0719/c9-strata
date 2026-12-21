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
import type { Data, Draft } from "./domain/types";
import { decodeDraft, dossier } from "./domain/exporter";
export default function App({ data }: { data: Data }) {
  const [tab, go] = useState(0);
  const [d, set] = useState(
    () =>
      decodeDraft(window.location.hash, data) ??
      fresh(
        data.teams.find((t) => t.shortName === "C9")!.id,
        data.teams.find((t) => t.name === "FlyQuest")!.id,
      ),
  );
  const [pair, pick] = useState([d.blueTeamId, d.redTeamId]);
  function openSeries(next: Draft) {
    set(next);
    pick([next.blueTeamId, next.redTeamId]);
    go(0);
    window.scrollTo(0, 0);
  }
  const sheet = dossier(d, data).slice(2).split("\n\n## ");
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
              onOpenScouting={() => go(1)}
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
            <ScoutingView
              data={data}
              pair={pair}
              pick={pick}
              openSeries={openSeries}
            />
          ) : (
            <ArchiveView data={data} open={openSeries} />
          )}
        </div>
      </main>
      <div className="print">
        {sheet.map((section, i) => {
          const [title, ...lines] = section.split("\n\n");
          return (
            <section key={i}>
              <h2>{title}</h2>
              {lines.map((line, j) => (
                <p key={j}>{line}</p>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}

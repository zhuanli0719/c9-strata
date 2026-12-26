import { Component, Suspense, useEffect, useState, lazy, type ReactNode } from "react";
import { Layout } from "./components/Layout";
import { DraftBoard } from "./components/DraftBoard";
const loadScouting = () =>
  import("./components/ScoutingView").then((m) => ({
    default: m.ScoutingView,
  }));
const ScoutingView = lazy(loadScouting);
import { ArchiveView } from "./components/ArchiveView";
import { ProofView } from "./components/ProofView";
import { fresh } from "./domain/draftEngine";
import type { Data, Draft } from "./domain/types";
import { decodeDraft, dossier } from "./domain/exporter";

class ViewErrorBoundary extends Component<
  { children: ReactNode; resetKey: number },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps: { resetKey: number }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="panel scouting-loading">
        <p>Failed to load this view.</p>
        <button className="button primary" onClick={() => location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}

export default function App({ data }: { data: Data }) {
  const [tab, go] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadScouting().catch(() => {});
    }, 600);
    return () => window.clearTimeout(id);
  }, []);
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
        onPrefetchScouting={() => void loadScouting().catch(() => {})}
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
            <ViewErrorBoundary resetKey={tab}>
              <Suspense
                fallback={
                  <div
                    className="panel scouting-loading"
                    role="status"
                    aria-label="Loading scouting charts"
                  >
                    <span className="spinner" aria-hidden="true" />
                    <span>Loading scouting charts…</span>
                  </div>
                }
              >
                <ScoutingView
                  data={data}
                  pair={pair}
                  pick={pick}
                  openSeries={openSeries}
                />
              </Suspense>
            </ViewErrorBoundary>
          ) : tab === 2 ? (
            <ArchiveView data={data} open={openSeries} />
          ) : (
            <ProofView data={data} openSeries={openSeries} />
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

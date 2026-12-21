import { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { load } from "./data/loader";
import App from "./App";
import "./index.css";
const root = createRoot(document.getElementById("root")!);
load()
  .then((data) =>
    root.render(
      <Suspense fallback={<progress aria-label="Loading scouting charts" />}>
        <App data={data} />
      </Suspense>,
    ),
  )
  .catch(() =>
    root.render(
      <button onClick={() => location.reload()}>
        Draft data unavailable · Retry
      </button>,
    ),
  );

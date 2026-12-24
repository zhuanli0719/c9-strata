import { createRoot } from "react-dom/client";
import { load } from "./data/loader";
import App from "./App";
import "./index.css";
const root = createRoot(document.getElementById("root")!);
load()
  .then((data) => root.render(<App data={data} />))
  .catch(() =>
    root.render(
      <div className="scouting-loading">
        <button className="button primary" onClick={() => location.reload()}>
          Draft data unavailable · Retry
        </button>
      </div>,
    ),
  );

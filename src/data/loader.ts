import type { Data } from "../domain/types";
const paths = import.meta.glob("./{fallback,generated}/*.json", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
async function read(folder: string) {
  const result = Object.fromEntries(
    await Promise.all(
      ["manifest", "teams", "players", "champions", "series_index"].map(
        async (key) => {
          const url = paths["./" + folder + "/" + key + ".json"];
          if (!url) throw Error("Missing " + key);
          const res = await fetch(url);
          if (!res.ok) throw Error(key);
          return [key, await res.json()];
        },
      ),
    ),
  );
  if (
    result.manifest.source !== "GRID" ||
    !result.champions.length ||
    result.teams.length < 2 ||
    !result.players.length ||
    !result.series_index.length
  )
    throw Error("Incomplete snapshot");
  return { ...result, live: folder === "generated" } as Data;
}
export async function load() {
  try {
    return await read("generated");
  } catch {
    return read("fallback");
  }
}

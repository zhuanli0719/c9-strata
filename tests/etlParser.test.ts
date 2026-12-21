import { Buffer } from "node:buffer";
import { expect, it } from "vitest";
import { csv, objective, extract } from "../scripts/parser.mjs";
it("parses quoted delimiters, escaped quotes and blanks", () =>
  expect(csv('id,"x,y","a""b",')).toEqual(["id", "x,y", 'a"b', ""]));
it("distinguishes objectives from duplicate completion events", () => {
  expect(objective("player-completed-slayHextechDrake")).toBe("Dragon");
  expect(objective("team-destroyed-tower")).toBe("Tower");
  expect(objective("team-completed-destroyTower")).toBeUndefined();
  expect(objective("player-completed-slayVoidGrub")).toBe("Voidgrub");
});
it("isolates broken event lines", () => {
  const stats = { badLines: 0 };
  expect(extract(Buffer.from("bad player-killed-player"), stats).games).toEqual(
    [],
  );
  expect(stats.badLines).toBe(1);
});

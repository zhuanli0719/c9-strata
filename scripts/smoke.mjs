import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  args: [
    "--disable-background-networking",
    "--disk-cache-dir=" + process.env.TEMP + "/strata-edge",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const check = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await page.goto(process.env.SMOKE_URL || "http://localhost:5173", {
    waitUntil: "domcontentloaded",
  });
  await page.locator(".rec article").first().waitFor();
  console.log(await page.locator("header .badge").innerText());
  for (const width of [390, 1280, 1440]) {
    await page.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
    await check();
  }
  for (let i = 0; i < 20; i++) await click("Apply");
  await click("Complete Game & Advance");
  assert.equal(await page.locator(".pool em").count(), 10);
  await click("Save Branch");
  await click("Apply");
  await click("Restore");
  assert.equal(await page.locator(".track svg").count(), 0);
  const downloaded = page.waitForEvent("download");
  await click("Markdown");
  const file = await downloaded;
  assert.match(fs.readFileSync(await file.path(), "utf8"), /## G1/);
  await click("Macro Scouting");
  await page.locator(".recharts-surface").first().waitFor();
  await check();
  await click("Series Archive");
  await page.locator("summary").first().click();
  await page
    .locator("details[open] article")
    .last()
    .getByRole("button")
    .click();
  await page.locator(".lock").waitFor();
  await check();
  console.log(
    "CDN loaded",
    await page
      .locator(".pool img")
      .evaluateAll((imgs) => imgs.filter((i) => i.naturalWidth > 0).length),
    "console",
    errors.slice(0, 3),
  );
  assert.equal(errors.length, 0);
  console.log(
    "Draft · G2 locks · restore · Markdown · scouting · archive · replay passed",
  );
} finally {
  await browser.close();
}

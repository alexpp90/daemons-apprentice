// Renders the README screenshots from real playthroughs (R23).
//
// The pictures are not mock-ups: tests/autoplay.sh plays the real game with
// TQ_KEEP_RAW=1, which keeps every byte the game wrote (colours included).
// This script cuts one screen out of such a recording, replays it in
// xterm.js (the terminal of VS Code) in a headless Chromium, and saves it
// as a PNG with a window frame.
//
//   cd tools/screenshots && npm install
//   TQ_KEEP_RAW=1 bash ../../tests/autoplay.sh full
//   node render.mjs                  # every shot in shots.json -> site/screenshots/
//   node render.mjs title            # only the shot named "title"
//
// Needs a Chromium or Chrome (CHROME=/path/to/chrome, default: found on PATH).

import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { HERE, ROOT, MARKER, findChrome, page, plain, rawScreens } from "./common.mjs";

const OUT = join(ROOT, "site", "screenshots");
const shots = JSON.parse(readFileSync(join(HERE, "shots.json"), "utf8"));
const only = process.argv.slice(2);

function pick(shot) {
  const all = rawScreens(shot.file).map((s) => s.replace(MARKER, "\r\n"));
  const hits = all.filter((s) => plain(s).text.includes(shot.screen));
  const scr = hits[shot.nth || 0];
  if (!scr) throw new Error(`${shot.name}: no screen contains ${JSON.stringify(shot.screen)}`);
  let out = scr;
  if (shot.until) {
    const { text, map } = plain(scr);
    let at = text.indexOf(shot.until);
    if (at < 0) throw new Error(`${shot.name}: ${JSON.stringify(shot.until)} not on the screen`);
    let end = text.indexOf("\n", at + shot.until.length);
    if (end < 0) end = text.length;
    if (shot.cutAtStart) end = at + shot.until.length;
    out = scr.slice(0, map[end]);
  }
  // Drop trailing empty lines, then show the cursor after the last text.
  return out.replace(/(\r?\n[ \t]*)+$/, "");
}

const browser = await chromium.launch({ executablePath: findChrome() });
const ctx = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1000, height: 1000 } });
mkdirSync(OUT, { recursive: true });
for (const shot of shots) {
  if (only.length && !only.includes(shot.name)) continue;
  const data = pick(shot);
  const p = await ctx.newPage();
  await p.setContent(page(shot, data));
  await p.waitForFunction(() => window.done === true);
  await p.waitForTimeout(150);
  const el = await p.$("#frame");
  const file = join(OUT, `${shot.name}.png`);
  await el.screenshot({ path: file, omitBackground: true });
  await p.close();
  console.log(`wrote site/screenshots/${shot.name}.png`);
}
await browser.close();

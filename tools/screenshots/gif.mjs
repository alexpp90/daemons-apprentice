// Renders site/screenshots/demo.gif: three moments of the game, played.
//
// Like the screenshots, it is made from a recording of a real playthrough
// (see render.mjs), so every line on the screen is what the game wrote. Only
// the pace is set here: how long a screen stays, and how fast the typing is.
//
//   TQ_KEEP_RAW=1 bash ../../tests/autoplay.sh full
//   node gif.mjs
//
// Needs Chromium or Chrome (see render.mjs) and ffmpeg.

import { mkdtempSync, writeFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { ROOT, findChrome, page, plain, rawScreens } from "./common.mjs";

const FILE = "sh-full.ansi";
const ROWS = 31;
// task: the prompt to play; read/type/done: seconds before the typing, per
// typed character, and after the answer.
const scenes = [
  { task: "t0_2", title: "Level 0: Hello, Terminal", read: 2.4, type: 0.11, done: 2.4 },
  { task: "t3_9", title: "Level 3: Making Things", read: 3.2, type: 0.06, done: 3.0 },
  { task: "tS2_3", title: "Side quest: The Supervisor", read: 4.6, type: 0.2, done: 6.5 },
];

const all = rawScreens(FILE);
// Splits the screen of a task into: before the typing, the typed command,
// and the answer.
function cut(task) {
  const mark = new RegExp(`(?:\\r?\\n)?<<TQ:${task}>>\\r?\\n`);
  const scr = all.find((s) => mark.test(s));
  if (!scr) throw new Error(`${task}: not in ${FILE}`);
  const [before, rest] = scr.split(mark);
  const m = rest.match(/^([^\n]*?\$\x1b\[0m )([^\r\n]*)(\r?\n[\s\S]*)$/);
  if (!m) throw new Error(`${task}: no prompt line found`);
  const answer = m[3].replace(/(\r?\n[ \t]*)+$/, "");
  if (!plain(answer).text.includes("[ press Enter ]")) throw new Error(`${task}: the answer is not complete`);
  return { before: before + "\r\n" + m[1], typed: m[2], answer };
}

const tmp = mkdtempSync(join(tmpdir(), "tq-gif-"));
const browser = await chromium.launch({ executablePath: findChrome() });
const ctx = await browser.newContext({ deviceScaleFactor: 1.5, viewport: { width: 1000, height: 1000 } });
const css = `#frame { padding: 0; } .win { border-radius: 0; box-shadow: none; }`;
const frames = [];
for (const s of scenes) {
  const { before, typed, answer } = cut(s.task);
  const p = await ctx.newPage();
  await p.setContent(page({ title: s.title, rows: ROWS }, before, css));
  await p.waitForFunction(() => window.done === true);
  const el = await p.$("#frame");
  const shot = async (seconds) => {
    await p.waitForTimeout(60);
    const file = join(tmp, `f${String(frames.length).padStart(4, "0")}.png`);
    await el.screenshot({ path: file });
    frames.push({ file, seconds });
  };
  const write = (d) => p.evaluate((x) => new Promise((ok) => window.term.write(x, ok)), d);
  await shot(s.read);
  for (const ch of typed) { await write(ch); await shot(s.type); }
  frames[frames.length - 1].seconds = 0.5;
  await write(answer);
  await shot(s.done);
  await p.close();
}
await browser.close();

// ffmpeg's concat list: the last file is named twice so its time counts.
const list = frames.map((f) => `file '${f.file}'\nduration ${f.seconds}`).join("\n")
  + `\nfile '${frames[frames.length - 1].file}'\n`;
writeFileSync(join(tmp, "list.txt"), list);
const out = join(ROOT, "site", "screenshots", "demo.gif");
execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"),
  "-vf", "split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
  "-fps_mode", "vfr", "-loop", "0", out], { stdio: "inherit" });
rmSync(tmp, { recursive: true });
const secs = frames.reduce((a, f) => a + f.seconds, 0);
console.log(`wrote site/screenshots/demo.gif: ${frames.length} frames, ${secs.toFixed(1)} s, ${(statSync(out).size / 1024).toFixed(0)} KB`);

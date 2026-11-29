// scripts/shots.mjs — capture real renders of Neon Brawl.
// Usage (from entry/):
//   node scripts/shots.mjs
// Serves the entry over http://127.0.0.1 (ES modules cannot load from
// file://) and captures 4 screenshots at 1280x720 into ../screenshots/
// via the ?shot= scenes in game/src/shots.js. Reports console errors +
// failed / external network requests (must be zero).
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { startServer, stopServer, isExternal } from "./server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { server, port } = await startServer(root);
const outDir = path.join(root, "screenshots");
fs.mkdirSync(outDir, { recursive: true });

const shots = [
  { file: "1-start.png", url: `http://127.0.0.1:${port}/game/index.html?shot=start` },
  { file: "2-play.png", url: `http://127.0.0.1:${port}/game/index.html?shot=play` },
  { file: "3-clash.png", url: `http://127.0.0.1:${port}/game/index.html?shot=clash` },
  { file: "4-result.png", url: `http://127.0.0.1:${port}/game/index.html?shot=result` },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const badRequests = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
page.on("requestfailed", (r) => badRequests.push(r.url()));
page.on("request", (r) => { if (isExternal(r.url())) badRequests.push("EXTERNAL: " + r.url()); });

for (const s of shots) {
  await page.goto(s.url, { waitUntil: "load" });
  await page.waitForTimeout(1500); // let the scene settle and render
  await page.screenshot({ path: path.join(outDir, s.file) });
  const size = fs.statSync(path.join(outDir, s.file)).size;
  console.log(s.file, size + " bytes");
}
await browser.close();
await stopServer(server);
console.log("console errors:", errors.length ? errors : "none");
console.log("failed/external requests:", badRequests.length ? badRequests : "none");
if (errors.length || badRequests.length) process.exit(1);
console.log("OK — 4 real screenshots in screenshots/");

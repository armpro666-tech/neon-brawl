// Quick headless gameplay test (run from entry/: node scripts/playtest.mjs).
// Loads the game, starts a VS-CPU match, fights with P1 keys, checks the
// state advances and P2 takes damage, forces a KO with the debug hook and
// checks the round ends with a winner — all with no console errors and
// no failed / external requests.
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { startServer, stopServer, isExternal } from "./server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { server, port } = await startServer(root);
const game = `http://127.0.0.1:${port}/game/index.html`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const badRequests = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
page.on("requestfailed", (r) => badRequests.push(r.url()));
page.on("request", (r) => { if (isExternal(r.url())) badRequests.push("EXTERNAL: " + r.url()); });

const state = () => page.evaluate(() => window.NEON.state());
await page.goto(game, { waitUntil: "load" });
await page.waitForTimeout(500);
const s0 = await state();
console.log("title:", JSON.stringify(s0));

// Start VS CPU with keyboard.
await page.keyboard.press("Digit1");
await page.waitForTimeout(1400); // intro runs 72 frames
const s1 = await state();
console.log("after intro:", JSON.stringify(s1));

// Walk toward the CPU and throw jabs/kicks for a few seconds.
await page.keyboard.down("KeyD");
await page.waitForTimeout(700);
await page.keyboard.up("KeyD");
for (let i = 0; i < 6; i++) {
  await page.keyboard.press("KeyF");
  await page.waitForTimeout(220);
  await page.keyboard.press("KeyG");
  await page.waitForTimeout(260);
}
const s2 = await state();
console.log("after fighting:", JSON.stringify(s2));

// Fire a plasma bolt (energy builds during the fight).
await page.keyboard.press("KeyH");
await page.waitForTimeout(700);
const s3 = await state();
console.log("after bolt:", JSON.stringify(s3));

// Pause and resume.
await page.keyboard.press("KeyP");
await page.waitForTimeout(200);
const paused = await page.evaluate(() => window.NEON.game.paused);
await page.keyboard.press("KeyP");
await page.waitForTimeout(200);
const resumed = await page.evaluate(() => !window.NEON.game.paused);
console.log("pause/resume:", paused, resumed);

// Force a KO and watch the round end with a winner.
await page.evaluate(() => window.NEON.damage(1, 200));
await page.waitForTimeout(300);
const s4 = await state();
console.log("after forced KO:", JSON.stringify(s4));
await page.waitForTimeout(2200); // roundEnd runs 110 frames, then round 2 intro
const s5 = await state();
console.log("round 2:", JSON.stringify(s5));

// Fire a plasma bolt from a neutral stance and watch it fly and hit.
await page.waitForTimeout(1500); // round 2 intro finishes, fight starts
const s5b = await state();
console.log("round 2 fight:", JSON.stringify(s5b));
await page.evaluate(() => window.NEON.setEnergy(0, 100));
await page.keyboard.press("KeyH");
// Poll fast: the bolt spawns after 12 startup frames and can cross a
// closing gap in ~100ms, so catch it in flight.
let sawBolt = false;
let s6 = null;
for (let i = 0; i < 14; i++) {
  await page.waitForTimeout(50);
  s6 = await state();
  if (s6.bolts === 1) { sawBolt = true; break; }
}
console.log("bolt seen in flight:", sawBolt, JSON.stringify(s6));
await page.waitForTimeout(1000);
const s7 = await state();
console.log("after bolt travels:", JSON.stringify(s7));

await browser.close();
await stopServer(server);
console.log("errors:", errors.length ? errors : "none");
console.log("failed/external:", badRequests.length ? badRequests : "none");
const ok =
  s0.phase === "title" &&
  s1.phase === "fight" &&
  s2.p2.hp < 100 &&
  s2.p1.x > 430 &&
  s3.bolts >= 0 &&
  paused === true &&
  resumed === true &&
  s4.phase === "roundEnd" &&
  s4.p1.wins === 1 &&
  (s5.phase === "intro" || s5.phase === "fight") &&
  s5.round === 2 &&
  sawBolt &&
  s7.p2.hp < 100 &&
  errors.length === 0 &&
  badRequests.length === 0;
console.log(ok ? "PLAYTEST OK" : "PLAYTEST FAILED");
process.exit(ok ? 0 : 1);

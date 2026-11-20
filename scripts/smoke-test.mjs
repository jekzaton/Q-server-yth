import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";

const port = 3197;
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  env: { ...process.env, QUEUE_DEMO_MODE: "true" },
  stdio: ["ignore", "pipe", "pipe"],
});

let serverLog = "";
child.stdout.on("data", (data) => { serverLog += data.toString(); });
child.stderr.on("data", (data) => { serverLog += data.toString(); });

async function ready() {
  for (let i = 0; i < 50; i++) {
    if (child.exitCode !== null) throw new Error(`Server exited early: ${serverLog}`);
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch { /* Server startup in progress. */ }
    await pause(200);
  }
  throw new Error(`Server did not become ready: ${serverLog}`);
}

try {
  await ready();

  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /โรงพยาบาลยางตลาด/);

  const response = await fetch(`${base}/api/queue/current?servicePointId=1`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const queue = await response.json();
  assert.equal(queue.demo, true);
  assert.equal(queue.servicePointId, "1");
  assert.equal(queue.recent.length, 5);
  assert.ok(queue.current.queueNumber);

  const points = await fetch(`${base}/api/queue/service-points`);
  assert.equal(points.status, 200);
  assert.equal((await points.json()).points.length, 3);

  const invalid = await fetch(`${base}/api/queue/current?servicePointId=1%20OR%201%3D1`);
  assert.equal(invalid.status, 400);

  const privateVisit = await fetch(`${base}/api/queue/visit?vn=123456`);
  assert.equal(privateVisit.status, 503);

  if (process.env.CAPTURE_SCREENSHOT === "1") {
    const screenshotPath = resolve("../qa-queue-display.png");
    await new Promise((done, reject) => {
      const browser = spawn("chromium", [
        "--headless=new", "--no-sandbox", "--disable-dev-shm-usage",
        "--hide-scrollbars", "--window-size=1920,1080",
        "--virtual-time-budget=5000", `--screenshot=${screenshotPath}`,
        base,
      ], { stdio: "ignore" });
      browser.on("error", reject);
      browser.on("exit", (code) => code === 0 ? done() : reject(new Error(`Chromium exit ${code}`)));
    });
    console.log(`QA screenshot: ${screenshotPath}`);
  }

  console.log("PASS: home page, current queue, service points, ID validation and protected visit endpoint");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
}

// Measures createTeamTheme in headless Chrome with DevTools CPU throttling,
// to approximate a mid-range phone (issue #7, ADR 0005). No dependencies
// beyond Vite and a local Chrome: it speaks the DevTools protocol directly.
//
//   pnpm --filter @fieldhouse/playground bench:device [-- --rate 4]
//
// CHROME=/path/to/chrome overrides the browser. --rate is the CPU slowdown
// factor; 4 is Lighthouse's "mid-tier mobile" setting.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const rateArg = process.argv.indexOf("--rate");
const RATE = rateArg === -1 ? 4 : Number(process.argv[rateArg + 1]);
const CHROME =
  process.env.CHROME ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const server = await createServer({
  root: new URL("..", import.meta.url).pathname,
  server: { port: 0 },
  logLevel: "error",
});
await server.listen();
const { port } = server.httpServer.address();

const profile = mkdtempSync(join(tmpdir(), "fh-bench-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "about:blank",
]);

try {
  const wsUrl = await new Promise((resolve, reject) => {
    chrome.stderr.on("data", (chunk) => {
      const match = /DevTools listening on (ws:\S+)/.exec(String(chunk));
      if (match) resolve(match[1]);
    });
    chrome.on("exit", () => reject(new Error(`Chrome exited (${CHROME})`)));
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve) => ws.addEventListener("open", resolve));
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { targetId } = await send("Target.createTarget", {
    url: "about:blank",
  });
  const { sessionId } = await send("Target.attachToTarget", {
    targetId,
    flatten: true,
  });
  await send("Emulation.setCPUThrottlingRate", { rate: RATE }, sessionId);
  await send(
    "Page.navigate",
    { url: `http://localhost:${port}/bench.html` },
    sessionId,
  );

  let result;
  for (let i = 0; i < 600 && !result; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const { result: value } = await send(
      "Runtime.evaluate",
      {
        expression: "JSON.stringify(window.__bench ?? null)",
        returnByValue: true,
      },
      sessionId,
    );
    result = JSON.parse(value.value ?? "null");
  }
  if (!result) throw new Error("Benchmark page did not finish");

  const fmt = (n) => `${n.toFixed(2)} ms`;
  console.log(`createTeamTheme, Chrome, CPU throttled ${RATE}x`);
  console.log(
    `  full theme (all colors), median of ${result.teams} teams: ${fmt(result.fullThemeMedianMs)}`,
  );
  console.log(
    `  full theme, worst team (${result.fullThemeWorstTeam}): ${fmt(result.fullThemeWorstMs)}`,
  );
  console.log(`  primary color only, median: ${fmt(result.oneColorMedianMs)}`);
  ws.close();
} finally {
  const exited = new Promise((resolve) => chrome.once("exit", resolve));
  chrome.kill();
  await exited;
  await server.close();
  rmSync(profile, { recursive: true, force: true });
}

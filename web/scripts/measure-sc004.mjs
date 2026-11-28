// SC-004 in a real browser (issue #37): drives headless Chrome through the DevTools
// protocol and reads the "SC-004" performance measures recorded by the spot page.
//
// Needs the API and a front server (`npm run preview` for the production build).
// Usage: node scripts/measure-sc004.mjs <chrome.exe> [baseUrl=http://localhost:4173]
// For a few depths: open the BTN spot (page load), then click the SB spot.
// Results are recorded in benchmarks/README.md.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [chrome, base = "http://localhost:4173"] = process.argv.slice(2);
if (!chrome) {
  console.error("usage: node scripts/measure-sc004.mjs <chrome.exe> [baseUrl]");
  process.exit(2);
}
const DEPTHS = [3, 9, 15, 20, 25];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Open a DevTools websocket; returns `send(method, params)` and `close()`. */
async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve) => ws.addEventListener("open", resolve));
  let lastId = 0;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  });
  return {
    send: (method, params = {}) =>
      new Promise((resolve) => {
        const id = ++lastId;
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      }),
    close: () => ws.close(),
  };
}

// Port 0: Chrome picks a free port and writes it to DevToolsActivePort, so a browser left
// over from another run can never be measured by mistake.
const userDir = mkdtempSync(join(tmpdir(), "sc004-"));
spawn(
  chrome,
  [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${userDir}`,
    "--no-first-run",
    "--window-size=1400,1000",
    "about:blank",
  ],
  { stdio: "ignore" },
);
const portFile = join(userDir, "DevToolsActivePort");
for (let i = 0; i < 100 && !existsSync(portFile); i++) await wait(100);
const port = readFileSync(portFile, "utf8").split("\n")[0];

const devtools = `http://127.0.0.1:${port}`;
const browser = await connect(
  (await (await fetch(`${devtools}/json/version`)).json()).webSocketDebuggerUrl,
);
const page = (await (await fetch(`${devtools}/json`)).json()).find((t) => t.type === "page");
const tab = await connect(page.webSocketDebuggerUrl);

const evaluate = async (expression) =>
  (await tab.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }))
    .result?.result?.value;

async function waitMeasure(name) {
  for (let i = 0; i < 200; i++) {
    const duration = await evaluate(
      `(performance.getEntriesByName(${JSON.stringify(name)}, "measure")[0] || {}).duration`,
    );
    if (typeof duration === "number") return duration;
    await wait(50);
  }
  return Number.NaN;
}

try {
  const solutions = await (await fetch(`${base}/api/solutions`)).json();
  const rows = [];
  for (const solution of solutions.filter((s) => DEPTHS.includes(s.depth))) {
    const fp = solution.fingerprint;
    await tab.send("Page.navigate", { url: `${base}/solutions/${fp}/root` });
    const open = await waitMeasure(`SC-004 /solutions/${fp}/root`);
    await evaluate(
      `[...document.querySelectorAll('nav[aria-label="Spot"] a')].find((a) => a.textContent.startsWith("SB")).click()`,
    );
    const sb = await waitMeasure(`SC-004 /solutions/${fp}/F`);
    const cells = await evaluate(
      `document.querySelectorAll('table[aria-label="Stratégie par main"] button').length`,
    );
    rows.push({
      depth: solution.depth,
      "BTN, chargement (ms)": Math.round(open),
      "SB, clic (ms)": Math.round(sb),
      cells,
    });
  }
  console.table(rows);
} finally {
  tab.close();
  await browser.send("Browser.close");
  browser.close();
  // Chrome's helper processes may hold the profile a little longer.
  rmSync(userDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
}

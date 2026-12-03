// Captures link-preview screenshots into public/link-previews/.
// Usage: node scripts/capture-previews.mjs <localOrigin> <debuggerUrl>
// Example: node scripts/capture-previews.mjs http://localhost:3100 http://127.0.0.1:9223
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const origin = process.argv[2] ?? "http://localhost:3100";

function trustedDebuggerUrl(value) {
  const parsed = new URL(value);
  const localHost = ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  const exactDedicatedEndpoint =
    parsed.protocol === "http:" &&
    localHost &&
    parsed.port === "9223" &&
    parsed.pathname === "/" &&
    !parsed.username &&
    !parsed.password &&
    !parsed.search &&
    !parsed.hash;
  if (!exactDedicatedEndpoint) {
    throw new Error(`debuggerUrl must be the dedicated local browser endpoint on port 9223: ${value}`);
  }
  return "http://127.0.0.1:9223";
}

const debuggerUrl = trustedDebuggerUrl(process.argv[3] ?? "http://127.0.0.1:9223");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "link-previews");

function assertLocalHttpUrl(value, label) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${label} is not a valid URL: ${value}`);
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error(`${label} must use http or https: ${value}`);
  }
  const allowedHosts = ["localhost", "127.0.0.1", "::1"];
  if (!allowedHosts.includes(parsed.hostname)) {
    throw new Error(`${label} must point to a local address: ${value}`);
  }
}

assertLocalHttpUrl(origin, "origin");
assertLocalHttpUrl(debuggerUrl, "debuggerUrl");

// Keep this list in sync with SITE_PREVIEWS in src/data/link-previews.ts.
const LOCAL_PAGES = [
  ["naferj", "/en"],
];

const EXTERNAL_SITES = [
  ["github-pr16", "https://github.com/NaferJ/luisardito-frontend/pull/16"],
  ["talentlylab", "https://talentlylab.com.ar"],
  ["ecobite", "https://ecobite-api-portal.vercel.app"],
  ["luisardito-shop", "https://luisardito.com/shop"],
  ["poxyram-api", "https://api.poxyram.com"],
  ["redlink", "https://redlinkagency.com"],
  ["lmsoluciones", "https://www.lmsoluciones.co"],
  ["devin", "https://devin.ai"],
];

const entries = [
  ...EXTERNAL_SITES.map(([slug, url]) => ({ slug, url, local: false })),
  ...LOCAL_PAGES.map(([slug, path]) => ({ slug, url: `${origin}${path}`, local: true })),
];

const targets = await fetch(new URL("/json/list", debuggerUrl).href).then((response) => response.json());
const target = targets.find((entry) => entry.type === "page");
assert.ok(target, "A dedicated browser debugging session must be running");
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let id = 0;
const pending = new Map();
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject, timeout } = pending.get(message.id);
    pending.delete(message.id);
    clearTimeout(timeout);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
  }
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const requestId = ++id;
    const timeout = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error(`CDP timeout: ${method}`));
    }, 30000);
    pending.set(requestId, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
}

async function evaluate(expression) {
  const response = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw new Error(JSON.stringify(response.exceptionDetails));
  return response.result.value;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForPageLoad(timeoutMs = 20000, deadline = Date.now() + timeoutMs) {
  if (Date.now() >= deadline) throw new Error("Page did not reach readyState complete");
  try {
    const state = await evaluate("document.readyState");
    if (state === "complete") return;
  } catch {
    // Navigation may still be committing; keep polling.
  }
  await sleep(250);
  return waitForPageLoad(timeoutMs, deadline);
}

await mkdir(outDir, { recursive: true });

const failures = [];

async function captureEntry(entry) {
  try {
    await send("Page.navigate", { url: entry.url });
    await waitForPageLoad(entry.local ? 15000 : 25000);
    await sleep(entry.local ? 2200 : 3000);
    const { data } = await send("Page.captureScreenshot", {
      format: "webp",
      quality: 82,
      clip: { x: 0, y: 0, width: 1280, height: 800, scale: 0.5 },
    });
    const file = join(outDir, `${entry.slug}.webp`);
    await writeFile(file, Buffer.from(data, "base64"));
    console.log(`PASS ${entry.slug} <- ${entry.url}`);
  } catch (error) {
    failures.push(entry.slug);
    console.log(`FAIL ${entry.slug} <- ${entry.url}: ${error instanceof Error ? error.message : error}`);
  }
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-color-scheme", value: "dark" },
      { name: "prefers-reduced-motion", value: "reduce" },
    ],
  });

  // Local pages render dark via the stored theme choice, not just the media query.
  await send("Page.navigate", { url: `${origin}/en` });
  await waitForPageLoad();
  await evaluate("localStorage.setItem('naferj-theme', 'dark'); true");

  await entries.reduce(
    (previous, entry) => previous.then(() => captureEntry(entry)),
    Promise.resolve(),
  );
} finally {
  socket.close();
}

if (failures.length > 0) {
  console.log(`Failed captures: ${failures.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log(`All ${entries.length} previews captured to public/link-previews/`);
}

import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPosts } from "../src/data/writing.ts";
import { site } from "../src/data/site.ts";

const origin = process.argv[2] ?? "http://localhost:3100";
const debuggerUrl = process.argv[3] ?? "http://127.0.0.1:9223";

const locale = "en";
const localizedPath = (path = "") => `/${locale}${path}`;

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

const ALLOWED_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function sanitizeUrl(input) {
  const resolved = new URL(input, origin);
  if (!["http:", "https:"].includes(resolved.protocol)) {
    throw new Error(`Unsafe protocol: ${resolved.protocol}`);
  }
  if (!ALLOWED_HOSTS.has(resolved.hostname)) {
    throw new Error(`Unsafe host: ${resolved.hostname}`);
  }
  return resolved.href;
}

async function safeFetch(input, init) {
  return fetch(sanitizeUrl(input), init);
}

const screenshots = await mkdtemp(join(tmpdir(), "portfolio-browser-"));
const targets = await safeFetch(new URL("/json/list", debuggerUrl).href).then((response) => response.json());
const target = targets.find((target) => target.type === "page");
assert.ok(target, "A dedicated browser debugging session must be running");
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});
let id = 0;
const pending = new Map();
const exceptions = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails.text);
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") exceptions.push("Browser console error");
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
    const timeout = setTimeout(() => { pending.delete(requestId); reject(new Error(`CDP timeout: ${method}`)); }, 15000);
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
async function waitFor(expression, attempts = 80) {
  if (await evaluate(expression)) return;
  if (attempts <= 1) throw new Error(`Timed out waiting for ${expression}`);
  await sleep(100);
  await waitFor(expression, attempts - 1);
}
async function navigate(path) {
  await send("Page.navigate", { url: `${origin}${path}` });
  await waitFor(`location.pathname === ${JSON.stringify(path)} && document.readyState === 'complete' && Boolean(document.querySelector('main h1'))`);
  await evaluate("document.fonts.ready.then(() => true)");
  await sleep(250);
}
async function viewport(width, height) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
}
async function screenshot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(join(screenshots, `${name}.png`), Buffer.from(data, "base64"));
}

const pressKey = async (key, code, windowsVirtualKeyCode) => {
  const text = key === "Enter" ? "\r" : undefined;
  await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode, text });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode });
};

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-reduced-motion", value: "reduce" },
      { name: "prefers-color-scheme", value: "dark" },
    ],
  });

  const posts = getPosts();
  const routes = [
    localizedPath(),
    localizedPath("/projects"),
    localizedPath("/writing"),
    ...posts.map((post) => localizedPath(`/writing/${post.slug}`)),
  ];
  const links = new Set();
  const firstArticle = posts[0] ? localizedPath(`/writing/${posts[0].slug}`) : undefined;
  await viewport(1440, 1000);

  const checkRoute = async (route) => {
    assert.equal((await safeFetch(`${origin}${route}`)).status, 200, route);
    await navigate(route);
    await waitFor(`[...document.images].filter(image => { const rect = image.getBoundingClientRect(); return rect.width > 0 && rect.height > 0 && rect.top < innerHeight && rect.bottom > 0 && !image.closest('details:not([open])'); }).every(image => image.complete && image.naturalWidth > 0)`);
    const state = await evaluate(`({ title: document.title, headings: document.querySelectorAll('main h1').length, overflow: document.documentElement.scrollWidth > innerWidth, robots: document.querySelector('meta[name="robots"]')?.content, links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')), missingImages: [...document.images].filter(image => image.complete && image.naturalWidth === 0 && !image.closest('details:not([open])')).map(image => image.getAttribute('src')) })`);
    assert.equal(state.headings, 1, `${route}: exactly one main h1`);
    assert.equal(state.overflow, false, `${route}: no document overflow`);
    assert.equal(state.missingImages.length, 0, `${route}: images loaded`);
    const sample = posts.some((post) => post.sample && route === localizedPath(`/writing/${post.slug}`));
    if (!site.indexable || sample) assert.match(state.robots ?? "", /noindex/, `${route}: indexing protection`);
    state.links.filter((link) => link.startsWith("/")).forEach((link) => links.add(link));
    console.log("PASS route", route, state.title);
    if (route === localizedPath()) {
      await screenshot("desktop");
      assert.ok((await evaluate("document.querySelectorAll('canvas').length")) >= 2, "home renders sky and footer ASCII canvases");
    }
    if (route === firstArticle) await screenshot("article");
    if (route === localizedPath("/writing")) await screenshot("writing");
  };
  await routes.reduce((chain, route) => chain.then(() => checkRoute(route)), Promise.resolve());

  const experienceRedirect = await safeFetch(`${origin}${localizedPath("/experience")}`);
  assert.equal(experienceRedirect.redirected, true, "/experience redirects");
  assert.equal(new URL(experienceRedirect.url).pathname, localizedPath(), "/experience lands on the home page");
  console.log("PASS /experience redirect");

  await [...links].reduce((chain, href) => chain.then(async () => {
    assert.equal((await safeFetch(new URL(href, origin))).status, 200, `internal link ${href}`);
  }), Promise.resolve());
  await [localizedPath("/missing-page"), localizedPath("/writing/missing-post"), localizedPath("/projects/missing-project")].reduce((chain, route) => chain.then(async () => {
    assert.equal((await safeFetch(`${origin}${route}`)).status, 404, route);
  }), Promise.resolve());
  console.log("PASS internal links and missing-route 404s");

  await navigate(localizedPath());

  // Theme menu: three-state system/light/dark with persistence.
  assert.equal(await evaluate("document.documentElement.dataset.theme"), "dark", "system theme resolves to emulated dark");
  const themeButton = `document.querySelector('header button[aria-haspopup="menu"]')`;
  assert.equal(await evaluate(`Boolean(${themeButton})`), true, "theme menu button exists");
  await evaluate(`${themeButton}.click()`);
  await waitFor(`Boolean(document.querySelector('[role="menu"]'))`);
  await evaluate(`[...document.querySelectorAll('[role="menuitemradio"]')].find(b => b.textContent.trim() === 'Light').click()`);
  await waitFor(`document.documentElement.dataset.theme === 'light'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-theme')"), "light", "theme choice persisted");
  assert.equal(await evaluate(`Boolean(document.querySelector('[role="menu"]'))`), false, "menu closes after selection");
  await navigate(localizedPath());
  assert.equal(await evaluate("document.documentElement.dataset.theme"), "light", "theme persists across reload");
  await evaluate(`${themeButton}.click()`);
  await waitFor(`Boolean(document.querySelector('[role="menu"]'))`);
  await evaluate(`[...document.querySelectorAll('[role="menuitemradio"]')].find(b => b.textContent.trim() === 'System').click()`);
  await waitFor(`document.documentElement.dataset.theme === 'dark'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-theme')"), "system", "system choice persisted");
  console.log("PASS theme menu states and persistence");

  // Theme menu keyboard: focus, Enter opens, Escape closes and returns focus.
  await evaluate(`${themeButton}.focus()`);
  await pressKey("Enter", "Enter", 13);
  await waitFor(`Boolean(document.querySelector('[role="menu"]'))`);
  await pressKey("Escape", "Escape", 27);
  await waitFor(`!document.querySelector('[role="menu"]') && document.activeElement === ${themeButton}`);
  console.log("PASS theme menu keyboard access");

  // Language switch keeps the visitor on the same path.
  await evaluate(`document.querySelector('a[hrefLang="es"]').click()`);
  await waitFor(`location.pathname === '/es' || location.pathname === '/es/'`);
  assert.equal(await evaluate("document.documentElement.lang"), "es", "Spanish locale active");
  await navigate("/es");
  console.log("PASS language switch");

  // Pause/play sky control in the footer.
  await navigate(localizedPath());
  const skyButton = `document.querySelector('footer button[aria-pressed]')`;
  assert.equal(await evaluate(`Boolean(${skyButton})`), true, "sky toggle exists");
  await evaluate(`${skyButton}.click()`);
  await waitFor(`${skyButton}.getAttribute('aria-pressed') === 'true'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-sky-paused')"), "1", "pause state persisted");
  await evaluate(`${skyButton}.click()`);
  await waitFor(`${skyButton}.getAttribute('aria-pressed') === 'false'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-sky-paused')"), "0", "play state persisted");
  console.log("PASS pause sky control");

  // Skip link.
  const skipResult = await evaluate(`(() => { const link = document.querySelector('.skip-link'); link.focus(); return { isActive: document.activeElement === link, href: link.getAttribute('href') }; })()`);
  assert.equal(skipResult.isActive, true, "skip link receives focus");
  assert.equal(skipResult.href, "#main-content", "skip link targets main content");
  await pressKey("Enter", "Enter", 13);
  await waitFor("document.activeElement.id === 'main-content'");
  console.log("PASS skip link");

  const checkViewport = async (width) => {
    await viewport(width, 900);
    const routesAtWidth = [localizedPath(), localizedPath("/projects"), localizedPath("/writing"), ...(firstArticle ? [firstArticle] : [])];
    await routesAtWidth.reduce((chain, route) => chain.then(async () => {
      await navigate(route);
      assert.equal(await evaluate("document.documentElement.scrollWidth > innerWidth"), false, `no overflow at ${width}: ${route}`);
      const chrome = await evaluate(`(() => { const header = document.querySelector('header').getBoundingClientRect(); const wordmark = document.querySelector('header a').getBoundingClientRect(); const theme = document.querySelector('header button').getBoundingClientRect(); return header.width <= innerWidth && wordmark.x >= 0 && theme.right <= innerWidth; })()`);
      assert.equal(chrome, true, `top bar fits at ${width}: ${route}`);
      if (width === 375 && route === localizedPath()) await screenshot("mobile");
    }), Promise.resolve());
    console.log("PASS viewport", width);
  };
  await [320, 375, 768, 1024, 1440].reduce((chain, width) => chain.then(() => checkViewport(width)), Promise.resolve());

  assert.equal((await safeFetch(`${origin}/en/opengraph-image`)).headers.get("content-type"), "image/png");
  if (!site.indexable || !site.url) assert.match(await safeFetch(`${origin}/robots.txt`).then((response) => response.text()), /Disallow: \//);
  assert.equal((await safeFetch(`${origin}/sitemap.xml`)).status, 200);
  assert.deepEqual(exceptions, []);
  console.log("PASS metadata assets, robots, sitemap, and no runtime errors");
} finally {
  console.log("Browser screenshots:", screenshots);
  socket.close();
}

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

const pressKey = async (key, code, windowsVirtualKeyCode, modifiers = 0) => {
  const text = key === "Enter" ? "\r" : undefined;
  await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode, text, modifiers });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode, modifiers });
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
  // Reset persisted UI choices so the interactive checks start from defaults.
  await evaluate("localStorage.removeItem('naferj-theme'); localStorage.removeItem('naferj-sound'); localStorage.removeItem('naferj-projects-view'); true");
  await navigate(localizedPath());

  // Theme pill: segmented radiogroup with three options, arrow-key support,
  // persistence, and a synced meta theme-color.
  assert.equal(await evaluate("document.documentElement.dataset.theme"), "dark", "system theme resolves to emulated dark");
  assert.equal(await evaluate("document.querySelectorAll('.theme-pill [role=\"radio\"]').length"), 3, "theme pill has three radios");
  const checkedLabel = `document.querySelector('.theme-pill [role="radio"][aria-checked="true"]').getAttribute('aria-label')`;
  assert.equal(await evaluate(checkedLabel), "System", "system option checked by default");

  await evaluate(`document.querySelector('.theme-pill [role="radio"][aria-checked="true"]').focus()`);
  await pressKey("ArrowRight", "ArrowRight", 39);
  await waitFor(`${checkedLabel} === 'Light'`);
  await waitFor(`document.documentElement.dataset.theme === 'light'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-theme')"), "light", "theme choice persisted");
  assert.equal(await evaluate(`document.querySelector('meta[name="theme-color"]').getAttribute('content')`), "#fdfcfb", "meta theme-color follows light");
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-label')"), "Light", "roving tabindex moves focus");

  await pressKey("ArrowRight", "ArrowRight", 39);
  await waitFor(`${checkedLabel} === 'Dark'`);
  await waitFor(`document.documentElement.dataset.theme === 'dark'`);
  assert.equal(await evaluate(`document.querySelector('meta[name="theme-color"]').getAttribute('content')`), "#09080d", "meta theme-color follows dark");

  await pressKey("ArrowLeft", "ArrowLeft", 37);
  await waitFor(`${checkedLabel} === 'Light'`);
  await evaluate(`[...document.querySelectorAll('.theme-pill [role="radio"]')].find(r => r.getAttribute('aria-label') === 'System').click()`);
  await waitFor(`${checkedLabel} === 'System'`);
  await waitFor(`document.documentElement.dataset.theme === 'dark'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-theme')"), "system", "system choice persisted");
  await navigate(localizedPath());
  assert.equal(await evaluate("document.documentElement.dataset.theme"), "dark", "theme persists across reload");
  console.log("PASS theme pill radiogroup, arrows, persistence, and theme-color meta");

  // Sound toggle persists the mute choice.
  const soundButton = `document.querySelector('.sound-toggle')`;
  assert.equal(await evaluate(`Boolean(${soundButton})`), true, "sound toggle exists");
  assert.equal(await evaluate(`${soundButton}.getAttribute('aria-pressed')`), "true", "sounds on by default");
  await evaluate(`${soundButton}.click()`);
  await waitFor(`${soundButton}.getAttribute('aria-pressed') === 'false'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-sound')"), "0", "mute state persisted");
  await evaluate(`${soundButton}.click()`);
  await waitFor(`${soundButton}.getAttribute('aria-pressed') === 'true'`);
  assert.equal(await evaluate("localStorage.getItem('naferj-sound')"), "1", "unmute state persisted");
  console.log("PASS sound toggle persistence");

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

  // Command palette: opens from the kbd pill, filters, Escape closes and
  // returns focus to the opener. Ctrl+K opens it too.
  const paletteDialog = `document.querySelector('dialog.palette-dialog')`;
  assert.equal(await evaluate(`Boolean(${paletteDialog})`), true, "palette dialog exists");
  const kbdPill = `document.querySelector('.kbd-pill')`;
  await evaluate(`${kbdPill}.focus()`);
  await evaluate(`${kbdPill}.click()`);
  await waitFor(`${paletteDialog}.open === true`);
  await waitFor(`document.activeElement && document.activeElement.classList.contains('palette-input')`);
  const totalOptions = await evaluate("document.querySelectorAll('.palette-option').length");
  assert.ok(totalOptions > 5, `palette lists items (${totalOptions})`);
  await send("Input.insertText", { text: "ecob" });
  await waitFor(`document.querySelectorAll('.palette-option').length < ${totalOptions}`);
  const filteredLabels = await evaluate("[...document.querySelectorAll('.palette-option-label')].map(el => el.textContent.toLowerCase())");
  assert.ok(filteredLabels.some((label) => label.includes("ecob")), "palette filters by query");
  await pressKey("Escape", "Escape", 27);
  await waitFor(`${paletteDialog}.open === false`);
  assert.equal(await evaluate(`document.activeElement === ${kbdPill}`), true, "focus returns to the opener");
  await pressKey("k", "KeyK", 75, 2);
  await waitFor(`${paletteDialog}.open === true`);
  await pressKey("Escape", "Escape", 27);
  await waitFor(`${paletteDialog}.open === false`);
  console.log("PASS command palette open, filter, escape, focus return, and Ctrl+K");

  // Experience accordion: first (current) entry open by default, several can
  // be open at once, aria-expanded tracks state.
  const expButtons = `[...document.querySelectorAll('.exp-row')]`;
  assert.equal(await evaluate(`${expButtons}.length`), 4, "four experience entries");
  assert.equal(await evaluate(`${expButtons}[0].getAttribute('aria-expanded')`), "true", "current entry open by default");
  assert.equal(await evaluate(`${expButtons}[1].getAttribute('aria-expanded')`), "false", "older entry collapsed");
  await evaluate(`${expButtons}[1].click()`);
  await waitFor(`${expButtons}[1].getAttribute('aria-expanded') === 'true'`);
  assert.equal(await evaluate(`${expButtons}[0].getAttribute('aria-expanded')`), "true", "multiple entries can stay open");
  assert.equal(await evaluate(`Boolean(document.getElementById(${expButtons}[1].getAttribute('aria-controls')))`), true, "accordion panel wired via aria-controls");
  await evaluate(`${expButtons}[1].click()`);
  await waitFor(`${expButtons}[1].getAttribute('aria-expanded') === 'false'`);
  console.log("PASS experience accordion");

  // Projects list/grid toggle with persistence.
  const viewRadios = `[...document.querySelectorAll('.segmented [role="radio"]')]`;
  assert.equal(await evaluate(`${viewRadios}.length`), 2, "view toggle has two options");
  assert.equal(await evaluate(`${viewRadios}[0].textContent.trim()`), "List", "list option first");
  assert.equal(await evaluate("document.querySelectorAll('.dim-list').length > 0 && document.querySelectorAll('.proj-card').length"), 0, "list view is the default");
  await evaluate(`${viewRadios}[1].click()`);
  await waitFor(`document.querySelectorAll('.proj-card').length === 5`);
  assert.equal(await evaluate("localStorage.getItem('naferj-projects-view')"), "grid", "grid view persisted");
  await navigate(localizedPath());
  await waitFor(`document.querySelectorAll('.proj-card').length === 5`);
  await evaluate(`${viewRadios}[0].click()`);
  await waitFor(`document.querySelectorAll('.dim-list').length > 0`);
  assert.equal(await evaluate("localStorage.getItem('naferj-projects-view')"), "list", "list view persisted");
  console.log("PASS projects list/grid toggle");

  // Link preview card follows the pointer over a content link. The scroll
  // event queued by scrollIntoView must flush first: the layer hides the card
  // on scroll, so a late scroll event would dismiss a just-shown card.
  await evaluate(`(() => {
    const section = [...document.querySelectorAll('section')].find((s) => s.querySelector('.segmented'));
    const anchor = section ? section.querySelector('.dim-list a[href]') : document.querySelector('.dim-list a[href]');
    anchor.scrollIntoView({ block: 'center' });
    return true;
  })()`);
  await sleep(250);
  const linkPoint = await evaluate(`(() => {
    const section = [...document.querySelectorAll('section')].find((s) => s.querySelector('.segmented'));
    const anchor = section ? section.querySelector('.dim-list a[href]') : document.querySelector('.dim-list a[href]');
    const rect = anchor.getBoundingClientRect();
    return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
  })()`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: linkPoint.x, y: linkPoint.y });
  await waitFor(`Boolean(document.querySelector('.link-preview-card.is-shown'))`);
  const previewTitle = await evaluate("document.querySelector('.link-preview-card .lp-title')?.textContent ?? ''");
  assert.ok(previewTitle.length > 0, "preview card shows a title");
  // Move into the right margin outside the content column: guaranteed
  // non-anchor so the card must hide.
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1410, y: linkPoint.y });
  await waitFor(`!document.querySelector('.link-preview-card.is-shown')`);
  await sleep(300);
  console.log("PASS link preview card on hover");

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

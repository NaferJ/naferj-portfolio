import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const cell = (date, tooltip) =>
  `<td data-ix="1" data-date="${date}"></td><tool-tip>${tooltip}</tool-tip>`;

const calendar = `<div data-from="2026-01-01 00:00:00 UTC" data-to="2026-09-10 00:00:00 UTC">${[
  cell("2026-09-07", "No contributions on September 7th."),
  cell("2026-09-08", "3 contributions on September 8th."),
  cell("2026-09-09", "1 contribution on September 9th."),
  cell("2026-09-10", "12 contributions on September 10th."),
].join("")}</div>`;

test("contribution page markup is parsed into weeks, days, and levels", async () => {
  globalThis.fetch = async (url, options) => {
    assert.ok(url.includes("/users/NaferJ/contributions"));
    assert.ok(options?.next?.revalidate > 0);
    assert.ok(options?.signal instanceof AbortSignal);
    return new Response(calendar);
  };
  const { getContributions } = await import("../src/lib/github.ts?parse-ok");
  const result = await getContributions();
  assert.ok(result);
  assert.equal(result.login, "NaferJ");
  assert.equal(result.total, 16);
  assert.equal(result.from, "2026-01-01");
  assert.equal(result.to, "2026-09-10");

  const days = result.weeks.flatMap((week) => week.days);
  const byDate = new Map(days.map((day) => [day.date, day]));
  assert.equal(byDate.get("2026-09-07")?.count, 0);
  assert.equal(byDate.get("2026-09-07")?.level, 0);
  assert.equal(byDate.get("2026-09-08")?.count, 3);
  assert.equal(byDate.get("2026-09-08")?.level, 1);
  assert.equal(byDate.get("2026-09-09")?.count, 1);
  assert.equal(byDate.get("2026-09-09")?.level, 1);
  assert.equal(byDate.get("2026-09-10")?.count, 12);
  assert.equal(byDate.get("2026-09-10")?.level, 4);

  for (const week of result.weeks) {
    assert.ok(week.days.length <= 7);
    for (let i = 1; i < week.days.length; i++) {
      const gap = (new Date(week.days[i].date).getTime() - new Date(week.days[i - 1].date).getTime()) / 86_400_000;
      assert.equal(gap, 1);
    }
  }
  assert.equal(days.at(-1)?.date, "2026-09-10");
});

test("non-OK responses return null instead of throwing", async () => {
  globalThis.fetch = async () => new Response("unavailable", { status: 503 });
  const { getContributions } = await import("../src/lib/github.ts?non-ok");
  assert.equal(await getContributions(), null);
});

test("malformed markup returns null instead of throwing", async () => {
  globalThis.fetch = async () => new Response("<html>Changed markup</html>");
  const { getContributions } = await import("../src/lib/github.ts?malformed");
  assert.equal(await getContributions(), null);
});

test("markup without contribution cells returns null", async () => {
  globalThis.fetch = async () =>
    new Response('<div data-from="2026-01-01 00:00:00 UTC" data-to="2026-09-10 00:00:00 UTC"></div>');
  const { getContributions } = await import("../src/lib/github.ts?empty-cells");
  assert.equal(await getContributions(), null);
});

test("network failure returns null instead of crashing the page", async () => {
  globalThis.fetch = async () => {
    throw new Error("Simulated offline state");
  };
  const { getContributions } = await import("../src/lib/github.ts?offline");
  assert.equal(await getContributions(), null);
});

test("GITHUB_USERNAME overrides the default login", async () => {
  process.env.GITHUB_USERNAME = "octocat-test";
  try {
    globalThis.fetch = async (url) => {
      assert.ok(url.includes("/users/octocat-test/contributions"));
      return new Response(calendar);
    };
    const { getContributions } = await import("../src/lib/github.ts?custom-user");
    const result = await getContributions();
    assert.equal(result?.login, "octocat-test");
  } finally {
    delete process.env.GITHUB_USERNAME;
  }
});

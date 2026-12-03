import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve as resolvePath } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { site, getSiteUrl, getDescription } from "../src/data/site.ts";
import { projects, getProjects, getProject } from "../src/data/projects.ts";
import { experienceEn, experienceEs, getExperience } from "../src/data/experience.ts";
import { agentItemsEn, agentItemsEs, getAgentItems } from "../src/data/ai-agents.ts";
import { postsEn, publications, getPosts, getPost, readingMinutes, formatDate } from "../src/data/writing.ts";
import enMessages from "../messages/en.json" with { type: "json" };
import esMessages from "../messages/es.json" with { type: "json" };

// src modules import each other through the "@/" alias, which Node's
// type stripping does not resolve. Register a small hook so the contract
// test below can exercise the real preview registry.
const SRC_DIR = fileURLToPath(new URL("../src/", import.meta.url));
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const rest = specifier.slice(2);
      for (const candidate of [`${rest}.ts`, `${rest}.tsx`, `${rest}/index.ts`, `${rest}/index.tsx`]) {
        const filePath = resolvePath(SRC_DIR, candidate);
        if (existsSync(filePath)) {
          return { url: pathToFileURL(filePath).href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const { getLinkPreview } = await import("../src/data/link-previews.ts");

function assertUnique(values) {
  assert.equal(new Set(values).size, values.length);
}

function assertUrl(value) {
  assert.ok(["https:", "http:"].includes(new URL(value).protocol));
}

test("profile has valid destinations and no invented production domain", () => {
  assert.ok(site.name);
  assert.ok(site.email.includes("@"));
  for (const link of [site.github, site.linkedin, site.instagram, site.twitter, site.coffee, site.currentWork.href]) {
    assertUrl(link);
  }
  if (site.url) assertUrl(getSiteUrl().href);
  else assert.equal(getSiteUrl(), undefined);
  if (site.indexable) assert.ok(getSiteUrl(), "Set the production URL before enabling indexing");
  assert.ok(getDescription("en"));
  assert.ok(getDescription("es"));
});

test("experience entries are localized, ordered, and reference real projects", () => {
  const slugs = new Set(getProjects().map((project) => project.slug));
  for (const list of [experienceEn, experienceEs]) {
    assert.ok(list.length > 0);
    for (const entry of list) {
      assert.ok(entry.company);
      assert.ok(entry.logo.startsWith("/"));
      assert.ok(entry.period);
      assert.ok(entry.roles.length > 0);
      for (const role of entry.roles) {
        assert.ok(role.role);
        assert.ok(role.period);
      }
      for (const slug of entry.projects ?? []) {
        assert.ok(slugs.has(slug), `experience project ${slug} exists`);
      }
    }
  }
  assert.equal(getExperience("es"), experienceEs);
  assert.equal(getExperience("en"), experienceEn);
});

test("agent items have a status kind in both locales", () => {
  for (const list of [agentItemsEn, agentItemsEs]) {
    assert.ok(list.length > 0);
    for (const item of list) {
      assert.ok(item.name);
      assert.ok(item.description);
      assert.ok(item.status);
      assert.ok(["live", "building"].includes(item.statusKind));
      if (item.href) assertUrl(item.href);
    }
  }
  assert.equal(getAgentItems("es"), agentItemsEs);
});

test("projects have unique routable slugs and complete case studies", () => {
  assertUnique(projects.map((project) => project.slug));
  for (const project of projects) {
    assert.match(project.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(getProject(project.slug), project);
    assert.ok(project.stack.length);
    if (project.href) assertUrl(project.href);
    if (project.icon) assert.ok(project.icon.startsWith("/"));
    if (project.preview) {
      assert.ok(project.preview.image.startsWith("/"));
      assert.ok(project.preview.width > 0 && project.preview.height > 0);
    }
  }
  assert.equal(getProject("does-not-exist"), undefined);
  for (const locale of ["en", "es"]) {
    const messages = locale === "en" ? enMessages : esMessages;
    const copy = messages.projectCopy;
    for (const project of projects) {
      const entry = copy[project.slug];
      assert.ok(entry, `project ${project.slug} has copy in ${locale}`);
      assert.ok(entry.name, `project ${project.slug} has name in ${locale}`);
      assert.ok(entry.description, `project ${project.slug} has description in ${locale}`);
      assert.ok(entry.sections.length, `project ${project.slug} has sections in ${locale}`);
      assert.ok(entry.sections.every((section) => section.title && section.text), `project ${project.slug} sections have title and text in ${locale}`);
    }
  }
});

test("writing has unique slugs, heading anchors, valid dates, and reading times", () => {
  assertUnique(postsEn.map((post) => post.slug));
  for (const post of getPosts()) {
    assert.match(post.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(post.date).toISOString().slice(0, 10), post.date);
    assert.equal(getPost(post.slug), post);
    assert.ok(readingMinutes(post) >= 1);
    const headings = post.body.filter((block) => block.type === "heading");
    assertUnique(headings.map((block) => block.id));
    for (const heading of headings) assert.match(heading.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
  assert.deepEqual(getPosts().map((post) => post.date), getPosts().map((post) => post.date).sort().reverse());
  assert.equal(formatDate("2026-09-01"), "Sep 1, 2026");
  assert.ok(formatDate("2026-09-01", "es").includes("2026"));
  assert.equal(getPost("does-not-exist"), undefined);
});

test("draft posts are excluded from lists and direct lookups", () => {
  const draft = { ...postsEn[0], slug: "unpublished-test", draft: true };
  postsEn.push(draft);
  try {
    assert.equal(getPost(draft.slug), undefined);
    assert.ok(getPosts().every((post) => !post.draft));
  } finally {
    postsEn.pop();
  }
});

test("external publications only use web URLs", () => {
  for (const publication of publications) assertUrl(publication.href);
});

test("message catalogs keep the same top-level shape in both locales", () => {
  const enKeys = Object.keys(enMessages).sort();
  const esKeys = Object.keys(esMessages).sort();
  assert.deepEqual(esKeys, enKeys);
});

test("every content link resolves to a link preview with existing assets", () => {
  const hrefs = new Set();
  const add = (href) => {
    if (href) hrefs.add(href);
  };

  for (const link of [
    site.github,
    site.linkedin,
    site.instagram,
    site.twitter,
    site.coffee,
    site.currentWork.href,
  ]) {
    add(link);
  }
  add(`mailto:${site.email}`);

  for (const list of [experienceEn, experienceEs]) {
    for (const entry of list) {
      add(entry.href);
      for (const slug of entry.projects ?? []) add(`/projects#${slug}`);
    }
  }

  for (const project of projects) {
    add(project.href);
    add(`/projects#${project.slug}`);
  }

  for (const list of [agentItemsEn, agentItemsEs]) {
    for (const item of list) add(item.href);
  }

  const routes = ["/", "/projects", "/writing", ...getPosts().map((post) => `/writing/${post.slug}`)];
  for (const route of routes) {
    add(route);
    add(`/en${route === "/" ? "" : route}`);
  }

  const unresolved = [];
  const missingAssets = [];
  for (const href of hrefs) {
    for (const locale of ["en", "es"]) {
      const preview = getLinkPreview(href, locale);
      if (!preview) {
        unresolved.push(`${href} (${locale})`);
        continue;
      }
      const assets = [preview.image, preview.avatar, preview.logo];
      for (const asset of assets) {
        if (asset && asset.startsWith("/") && !existsSync(new URL(`../public${asset}`, import.meta.url))) {
          missingAssets.push(`${asset} (from ${href}, ${locale})`);
        }
      }
    }
  }

  assert.deepEqual(unresolved, []);
  assert.deepEqual(missingAssets, []);
});

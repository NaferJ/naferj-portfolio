import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { site, getSiteUrl, getDescription } from "../src/data/site.ts";
import { projects, getProjects, getProject } from "../src/data/projects.ts";
import { technologies } from "../src/data/technologies.ts";
import { experienceEn, experienceEs, getExperience } from "../src/data/experience.ts";
import { agentItemsEn, agentItemsEs, getAgentItems } from "../src/data/ai-agents.ts";
import { postsEn, publications, getPosts, getPost, readingMinutes, formatDate } from "../src/data/writing.ts";
import enMessages from "../messages/en.json" with { type: "json" };
import esMessages from "../messages/es.json" with { type: "json" };

import { getLinkPreview } from "../src/data/link-previews.ts";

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
    for (const name of project.stack) {
      const { icon, group } = technologies[name];
      assert.ok(existsSync(new URL(`../public/tech/${icon}.svg`, import.meta.url)), name);
      assert.ok(enMessages.toolkit[group] && esMessages.toolkit[group], group);
    }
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

test("project, company, and workflow previews use existing images", () => {
  const links = [
    site.currentWork.href,
    ...projects.map((project) => project.href),
    ...experienceEn.map((entry) => entry.href),
    ...agentItemsEn.map((item) => item.href),
  ];
  for (const href of links.filter(Boolean)) {
    const preview = getLinkPreview(href);
    assert.ok(preview?.title, href);
    assert.ok(existsSync(new URL(`../public${preview.image}`, import.meta.url)), href);
  }
});

test("social, email, and navigation links have no preview", () => {
  for (const href of [site.github, site.linkedin, site.twitter, site.instagram, site.coffee,
    `mailto:${site.email}`, "/en", "/es/projects", "/writing", "/en/writing/why-my-portfolio-looks-simple"]) {
    assert.equal(getLinkPreview(href), null, href);
  }
});

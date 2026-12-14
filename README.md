# NaferJ Portfolio

Personal portfolio rebuilt with Next.js App Router, React, strict TypeScript, and Tailwind CSS.

## Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- ESLint
- GitHub Actions
- Dependabot

## Local development

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

## Verification

```bash
npm run lint
npm run typecheck
npm run build
```

## Deployment

Production runs as a standalone Next.js Docker container on the VPS. Pushes to `main` build `ghcr.io/naferj/naferj-portfolio` through `.github/workflows/prod-cd.yml`; the SSH deploy runs when the repository variable `PROD_DEPLOY_ENABLED` is `true`. Roll back with the workflow's `image_tag` input set to a previous commit SHA.

## Structure

```text
src/app/                         Next.js routes, layouts, metadata, and styles
src/components/                  Server and client components
src/data/                        Typed content: site, projects, experience, writing, AI agents
src/i18n/                        next-intl routing and navigation helpers
src/lib/                         ASCII sky renderer, GitHub fetcher, theme and SEO helpers
messages/                        English and Spanish UI copy, including project case studies
public/                          Static portfolio assets
tests/                           Content, GitHub parser, and browser smoke tests
.ai/                             Planning principles and handoff templates
.devin/rules/                    Devin repository rules
.github/ISSUE_TEMPLATE/          Issue templates
.github/workflows/               CI and project automation
.windsurf/                       Windsurf repository rules
AGENTS.md                        Repository workflow and conventions
```

## Make it yours

The site works without a CMS. Personal content lives in these files:

| File | Edit here |
| --- | --- |
| `src/data/site.ts` | Name, biography, avatar, contact details, current work, production URL |
| `src/data/projects.ts` | Project slugs, types, years, stacks, icons, links, and preview images |
| `messages/*.json` (`projectCopy`) | Project names, descriptions, and case-study sections in English and Spanish |
| `src/data/experience.ts` | Companies, roles, dates, logos, and linked project slugs |
| `src/data/ai-agents.ts` | "How I work" items with live/building status |
| `src/data/writing.ts` | Articles, dates, topics, and external publications |

Project and article detail pages are generated from each entry's `slug`. Keep slugs unique and use lowercase words separated by hyphens. Dates use `YYYY-MM-DD`.

### Publishing locally

Add a post to `posts` in `src/data/writing.ts`. The article body supports paragraphs, headings, quotes, lists, and code blocks; the existing samples show every supported block. Give each heading a unique `id` for the article's table of contents. Reading times, recent-writing links, search results, and topic filters update automatically.

- `draft: true` keeps a post out of listings and makes its detail route unavailable.
- `sample: true` visibly marks template content and prevents its detail page from being indexed. Remove this flag after replacing the example with your own work.
- Add links to books, papers, or guest articles in the `publications` array. An honest empty state is shown until you have something to add.
- Local content changes require a new production build/deployment. No external publishing account is needed.

### Before launch

1. Replace the sample projects and posts, and review the existing biography and work history.
2. Set `site.url` to your real production origin. It is intentionally blank; social preview URLs use localhost during local development.
3. Add `site.email` if you want the contact button to open an email composer. Otherwise it links to your GitHub profile. Update the contact description to match.
4. Set `site.indexable` to `true` when your content is ready. Until then, the whole template requests no indexing and the sitemap is empty. Sample detail pages stay excluded even after launch.
5. Run the verification commands, then deploy through the Docker/CD workflow described above. The generated social image and favicon already match the site design.

The GitHub activity graph is optional and needs no credentials: the public contributions page is fetched server-side and revalidated every six hours. Set `GITHUB_USERNAME` in `.env` to chart a different account. Upstream failures render a fallback link instead of breaking the page.

## Regression checks

With Node.js 22.18+ or 24:

```bash
node --experimental-strip-types --test tests/content.test.mjs tests/github.test.mjs
```

These checks validate content and mock GitHub responses, including offline behavior and private-repository exclusion. Browser smoke-test setup is recorded in `AGENTS.md`.

## Project workflow

Plan work in the [portfolio project in Linear](https://linear.app/naferj/project/portfolio-605aa5dbdfd4). Use the native priority field, one category label, and cycles for sprint planning. GitHub Issues accepts external reports.

The repository owner handles commits, pushes, and pull requests.

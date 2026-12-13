# NaferJ Portfolio

Personal portfolio built with Next.js 16 App Router, React 19, strict TypeScript, and Tailwind CSS 4.

See `.devin/rules/naferj-portfolio.md` for complete repository conventions.

## Before starting any task

Read these files at the start of every session:

- `.github/pull_request_template.md`
- `.github/ISSUE_TEMPLATE/feature.md`
- `.github/ISSUE_TEMPLATE/content.md`
- `.github/ISSUE_TEMPLATE/tooling.md`
- `.ai/principles.md`
- `.devin/rules/naferj-portfolio.md`
- `AGENTS.md`

Do not invent issue or PR formats. The assistant never commits, pushes, rewrites Git history, or creates pull requests. The repository owner handles those operations.

## Commands

All Node.js commands run natively on Windows (Node 22+ required).

- `npm ci` — install exactly from `package-lock.json`
- `npm run dev` — start the development server
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript without emitting files
- `npm run build` — create the production build
- `npm run start` — serve the production build

## Cross-platform lock file

CI runs on `ubuntu-latest`. To keep `package-lock.json` compatible with both Windows and Linux CI, use `npm ci` for installs and avoid switching between Windows and WSL for npm commands. If the lock file gets corrupted, delete `node_modules` and `package-lock.json`, then run `npm install` once to regenerate.

## Code conventions

- English only in code, comments, logs, identifiers, and commit messages.
- Commit generators must ignore historical Spanish commits and always produce an English title and body.
- No emojis in code, logs, comments, or documentation.
- Strict TypeScript. Do not use `any` or non-null assertions to silence errors.
- Use the `@/*` alias for imports from `src/*`.
- Prefer small, accessible components and semantic HTML.
- Keep client components limited to browser interaction.
- Use `next/image` and `next/font` for optimized assets where appropriate.
- Keep portfolio content in typed data modules rather than duplicating it in components.
- Never commit secrets. Every environment variable must have a safe placeholder in `.env.example`.

## Local verification

Before handing work back, all commands must pass:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

## Deployment

- `Dockerfile` builds the standalone production image; `docker-compose.yml` is the VPS contract (loopback port `127.0.0.1:3010`, external `ingress-net` network). Do not change the port or network without checking the VPS provisioning.
- `.github/workflows/prod-cd.yml` builds `ghcr.io/naferj/naferj-portfolio` (amd64 only) on every push to `main` and deploys over SSH. The deploy job is inert until the repository variable `PROD_DEPLOY_ENABLED` is `true`; image builds always run.
- Analytics are compile-time: the CD build passes `NEXT_PUBLIC_UMAMI_WEBSITE_ID` and `UMAMI_UPSTREAM` from repository variables. Changing a variable only affects images built afterwards.
- Rollback: `workflow_dispatch` with the previous commit SHA as `image_tag` redeploys that image without rebuilding.

## Issue tracking (Linear)

The backlog lives in Linear — workspace `NaferJ`, team key `NAF`, project `portfolio`. Issues are created in Linear only, never on GitHub. Follow the global workflow in the user's `AGENTS.md` ("Issue tracking (Linear)") and the `new-issue` skill.

- Exactly one category label per issue: `feature` `bug` `ops` `content` `tooling`. Priority uses Linear's native field. Sprints are Linear cycles — `sprint-N` labels are retired.
- Assign every issue to `NaferJ` at creation.
- Branch names embed the lowercase issue id (e.g. `feat/naf-24-short-slug`). Use `prepare-pr` and write `Closes NAF-N` in the PR body for completed work or `Refs NAF-N` for partial work. Linear handles review and merge transitions.
- The templates in `.github/ISSUE_TEMPLATE/` remain the structural reference for a well-written issue.
- The GitHub Issues tab stays enabled for external reports only — check Linear for a matching or synced ticket before filing, then close the original with a link.

## Content and launch settings

- `src/data/site.ts` holds identity, biography, contact links, current work, and the production URL. Set `url` and set `indexable` to `true` only after personalizing the template. Without a URL, social-image metadata uses localhost for local development.
- `src/data/projects.ts` holds project rows (slugs, stacks, icons, links, previews). Case-study copy lives in `messages/*.json` under `projectCopy`. `sample: true` labels an example and excludes its detail page from indexing.
- `src/data/experience.ts` holds work history and local logo paths; `projects` entries link to project slugs.
- `src/data/ai-agents.ts` holds the "How I work" items and their live/building status.
- `src/data/writing.ts` holds typed posts and external publications. `draft: true` excludes a post from listings and direct routes; `sample: true` visibly labels template content. Article headings require unique URL-safe IDs.
- Writing is local; no CMS or additional publishing credentials are required.
- GitHub configuration in `.env.example` is optional. The public contribution graph renders without a token; `GITHUB_USERNAME` selects the account. Upstream failures must not crash the portfolio.
- `NEXT_PUBLIC_UMAMI_WEBSITE_ID` (build-time) enables the self-hosted Umami tracker, served first-party from `/u/script.js` and proxied to `UMAMI_UPSTREAM`. Without it, the Vercel Analytics and Speed Insights components render.

## Additional verification

- With Node.js 22.18+ or 24, run `node --experimental-strip-types --test tests/content.test.mjs tests/github.test.mjs` for content contracts and mocked GitHub parser tests. The tests make no live GitHub requests.
- `tests/browser-smoke.mjs` exercises a running production server through a dedicated Chromium/Edge debugging session. Run `node --experimental-strip-types tests/browser-smoke.mjs http://localhost:3100 http://127.0.0.1:9223` after starting that server and a separate headless browser with remote debugging on port 9223. Do not attach it to a personal browsing session. Screenshots go to a temporary directory.
- Browser checks cover routes, links, redirects, 404s, theme and language switching, the pause-sky control, keyboard access, metadata, and widths of 320, 375, 768, 1024, and 1440 pixels.

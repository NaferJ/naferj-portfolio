## Issue

<!-- Reference the Linear issue, e.g. NAF-24. The branch name embeds the lowercase
     issue id, which links this PR to the ticket and drives the automatic status
     transitions. Do not use Closes #NN — GitHub issues are external intake only. -->

NAF-

## What

<!-- Describe the change concretely. -->

## Why

<!-- Explain the user, design, or engineering problem. -->

## Scope / Non-goals

<!-- State what this change includes and deliberately does not include. -->

## Release impact

<!-- Explain whether this changes the public portfolio experience. -->

## Verification

- `npm ci`
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- Manual browser verification, if applicable

## Merge checks

- CI
- Dependency review
- Vercel preview

## Rollback

<!-- Explain how this change can be safely reverted. -->

## Labels

- Category: `feature` / `ops` / `content` / `tooling` / `bug`

## Linear workflow

- The linked ticket moves to **In Review** automatically when this PR opens — no manual status updates.
- The ticket moves to **Done** automatically when this PR merges.

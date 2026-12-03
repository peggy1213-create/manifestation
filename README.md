# Clear Path (顯化)

A science-based manifestation (顯化) web app for Taiwan, zh-TW first. See
[`CLAUDE.md`](./CLAUDE.md) for the product rules, language rules and design that every
change follows.

## MVP shape

One Next.js app, exported as static files (`output: 'export'`) and served from Cloudflare
as Worker static assets. There is no server runtime yet, so what a person writes stays in
their browser (`src/storage`). D1, R2 and Google sign-in arrive when the app moves onto a
real Worker.

## Requirements

- Node 22 (see `.nvmrc`)
- pnpm (`corepack enable`)

## Setup

```bash
pnpm install
```

```bash
pnpm dev
```

Then open <http://localhost:3000>.

## Commands

```bash
pnpm dev        # Next.js dev server
pnpm build      # static export to ./out
pnpm lint       # eslint
pnpm typecheck  # tsc --noEmit
pnpm test       # vitest: src/core and src/storage
pnpm e2e        # playwright smoke test (starts its own dev server)
pnpm preview    # build, then serve ./out with wrangler, as Cloudflare will
```

`pnpm e2e` needs Chromium. On a fresh machine run `pnpm exec playwright install chromium`
once.

## Layout

```
src/app/         routes and layout (server components by default)
src/components/  React components
src/core/        pure domain logic: WOOP, the 66-day path. No React. Unit tested.
src/storage/     data access. Every function takes a userId and scopes by it.
messages/        zh-TW copy, read through next-intl
content/         MDX resources
docs/            notes, including docs/prototype/ and the Cloudflare setup
e2e/             Playwright specs
```

Domain logic belongs in `src/core` with tests, never in a component.

## Deployment

Cloudflare's Git integration builds and deploys this repository directly:

- `main` → production
- any other branch or pull request → its own preview URL, posted on the PR

The one-time dashboard setup is in [`docs/cloudflare-setup.md`](./docs/cloudflare-setup.md).
No Cloudflare API token is stored in GitHub.

## CI

`.github/workflows/ci.yml` runs lint, typecheck, tests and the build on every pull request
and on pushes to `main`. It does **not** deploy — Cloudflare does that. The Playwright
suite is not in CI yet; run `pnpm e2e` locally.

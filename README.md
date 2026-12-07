# Clear Path (顯化)

A science-based manifestation (顯化) web app, zh-TW first with English alongside it. See
[`CLAUDE.md`](./CLAUDE.md) for the product rules, language rules and design that every
change follows.

## MVP shape

One Next.js app, exported as static files (`output: 'export'`) and served from Cloudflare
as Worker static assets. There is no server runtime yet, so what a person writes stays in
their browser (`src/storage`). D1, R2 and Google sign-in arrive when the app moves onto a
real Worker.

The loop a tester can run today, in either locale: read what the practice is and the
research behind it on `/`, write a 顯化 at `/new/` (願望 → 結果 → 障礙 → 計畫), then
`/today/` for the if-then card, the three-minute rehearsal and recording the day;
`/board/` for the process-first 顯化板; `/jars/` for the jar, the shelf and the two ways
of sharing; `/privacy/` and `/settings/` for what is stored and how to back it up or
delete it.

A marble is one thing done today, in three kinds — did the step, rehearsed the process,
adjusted when the obstacle turned up. 22 marbles fill a jar, and three jars is the 66-day
path.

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
pnpm check:copy # banned words, and every key in every locale
pnpm e2e        # playwright: the whole loop, plus axe on every page
pnpm preview    # build, then serve ./out with wrangler, as Cloudflare will
pnpm lighthouse # mobile Lighthouse against a running preview
```

`pnpm lighthouse` needs the preview up, and takes the URL as an argument:

```bash
pnpm preview
```

```bash
pnpm lighthouse http://127.0.0.1:8787
```

Every category has to reach 90 on every page. Run it against the preview and never against
`pnpm dev`: the dev server ships unminified bundles, so a score from it means nothing.

`pnpm e2e` needs Chromium. On a fresh machine run `pnpm exec playwright install chromium`
once.

## Layout

```
src/app/[locale]/  routes and layout, one tree per locale
src/app/page.tsx   `/` — picks a locale from the browser and redirects
src/components/    React components; src/components/practice/ is the app itself
src/core/          pure domain logic: WOOP, the 66-day path, the jar and its marbles,
                   where each marble sits, the shared summary, the viewer's today,
                   per-locale crisis resources and the self-harm check. No React.
                   Unit tested.
src/storage/       data access. Every function takes a userId and scopes by it.
src/i18n/          the locale list, matching, and the next-intl request config
messages/          zh-TW.json and en.json, read through next-intl
content/           MDX resources
docs/              notes, including docs/prototype/ and the Cloudflare setup
e2e/               Playwright specs
```

Domain logic belongs in `src/core` with tests, never in a component.

## Languages

`/zh-TW/` and `/en/` are both written out at build time; `/` reads the browser's language
and redirects, since a static export has no server to negotiate `Accept-Language`. Add a
locale in `src/i18n/routing.ts` and a `messages/<locale>.json` to match.

Readers are worldwide, so nothing may assume a timezone: calendar-day logic goes through
`src/core/today.ts`, which works in the viewer's own zone.

## Deployment

Cloudflare's Git integration builds and deploys this repository directly:

- `main` → production
- any other branch or pull request → its own preview URL, posted on the PR

The one-time dashboard setup is in [`docs/cloudflare-setup.md`](./docs/cloudflare-setup.md).
No Cloudflare API token is stored in GitHub.

## CI

`.github/workflows/ci.yml` runs lint, the copy check, typecheck, unit tests and the build
on every pull request and on pushes to `main`, and a second job runs the Playwright suite
including the axe pass. It does **not** deploy — Cloudflare does that.

Lighthouse is not in CI on purpose: it wants the built site served the way Cloudflare
serves it, and a shared runner's timings are noisy enough that a 90 floor would fail for
reasons that have nothing to do with the change. Run it by hand before shipping.

## Analytics

There are none, and that is deliberate. Cloudflare Web Analytics is cookieless, but it is
still a third-party script on every page, which the first product rule in `CLAUDE.md`
rules out. Nothing about how testers use the app is measured; ask them instead.

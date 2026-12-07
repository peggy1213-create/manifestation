# Clear Path (顯化)

A science-based manifestation (顯化) web app, zh-TW first and English alongside it. Users write a 顯化 with WOOP
(Wish, Outcome, Obstacle, Plan), build a process-first vision board (顯化板), rehearse it in a
3-minute guided session, and record daily footprints on a 66-day path.

## Product rules (never break)

- Evidence over magic. No "universe", "vibration", "attract" or brain-mechanism claims in copy.
- Every outcome visualisation is followed by the obstacle and an if-then plan.
- Process over outcome: rehearsal and vision board give most space to repeatable steps.
- Kind tracking: missed days are neutral grey. No streak shaming, no countdowns, no guilt copy.
- Private by default. Note text and photos never leave our own Cloudflare account.
- No third-party analytics or tracking scripts. Metrics come from our own D1 data.
- Self-help, not therapy. If text mentions self-harm, show the crisis resource for the
  reader's locale gently (src/core/safety.ts). Never hardcode one country's number: 安心專線
  1925 is right in zh-TW and useless to a reader in Berlin. Add a region's resource there
  before shipping the app to that region.

## Language

- Two first-class locales: zh-TW and en. Neither is a machine translation of the other.
  Copy lives in messages/<locale>.json and is read through next-intl. Routes are
  /zh-TW/... and /en/...; `/` picks by the browser's language. Locales are listed in
  src/i18n/routing.ts, with matchLocale unit tested.
- Adding a key means adding it to every locale in the same change. A missing key is a bug.
- zh-TW: use 顯化 / 願望, never 目標. 實現 not 達成, 小行動 not 任務, 記下今天 not 打卡,
  足跡 not 進度/KPI, 今天沒做到 not 失敗.
- English: never "goal", "target", "KPI", "achieve". Avoid "manifestation" too — in English
  it reads as law-of-attraction, which the first product rule rejects. Describe what the app
  does: a wish, what gets in the way, an if-then plan, a small step today, footprints behind
  you. The English product name is undecided, so copy does not lean on one.
- Code and database may use plain technical names (manifestations, checkins).

## MVP shape (what is actually built right now)

The repo is currently ONE Next.js app at the root, exported as static files
(`output: 'export'`) and served from Cloudflare as Worker static assets:

- `src/app/[locale]`, `src/components`, `src/core`, `src/storage`, `src/i18n`, `messages/`,
  `content/`, `docs/`. Both locale trees are written out at build time.
- Routes, both trees: `/` (what the practice is, the four steps, the research notes),
  `/new/` (write a 顯化), `/today/`, `/board/`, `/jars/`, `/privacy/`, `/settings/`, and
  `/styleguide/`, which is not linked from the app.
- No server runtime, so there is no D1, no R2, no OAuth and no API route. What a person
  writes stays in their browser (`src/storage`, localStorage).
- Deployed by Cloudflare's Git integration (Workers Builds): `main` is production, every
  other branch and PR gets its own preview URL. No Cloudflare API token in GitHub.
  Setup steps: `docs/cloudflare-setup.md`.
- GitHub Actions runs lint, typecheck, test and build only.

### The jar

A marble is one thing someone did today, and there are three kinds, one per repeatable
move: `step` (the if-then plan fired), `rehearsal` (the three-minute session) and `adjust`
(the obstacle turned up and the plan changed). A day can hold one of each and none is
required. A jar holds 22 marbles — about three weeks — so three full jars is the 66-day
path; a jar you can actually fill is the point of the metaphor. `src/core/jar.ts` owns the
counts, `src/core/jar-layout.ts` owns where each marble sits, and the layout is shared by
the SVG jar on screen and the 1080×1350 canvas picture for sharing so the two cannot drift.

The "Stack" section below is the target the app grows into. Moving there means adding
`main` to `wrangler.jsonc`, switching to `@opennextjs/cloudflare` and dropping
`output: 'export'`. Until then, read the stack and auth rules as the plan, not as the
code: `packages/*`, Drizzle, D1 and the OAuth flow do not exist yet.

## Stack (target, Cloudflare only)

- pnpm + Turborepo monorepo
  - apps/web: Next.js (App Router) on Cloudflare Workers via @opennextjs/cloudflare,
    TypeScript strict, Tailwind
  - packages/core: pure TS domain logic (WOOP model, 66-day cycle, streaks, cue rules), no React
  - packages/auth: hand-rolled OAuth 2.0 authorization code + PKCE, Web Crypto only
  - packages/tokens: design tokens shared by web and future Expo app
  - apps/mobile: Expo (added in phase 4)
- Database: Cloudflare D1 (SQLite). Migrations in migrations/ via wrangler d1 migrations.
  Typed queries with Drizzle ORM (drizzle-orm/d1). No RLS exists: every query goes through
  packages/core/repo functions that take userId and scope by it. Never query D1 from components.
- Files: Cloudflare R2, private bucket; photos served only through an authenticated Worker route.
- Scheduled work: Cron Triggers. Rate limits: Workers rate-limiting binding.
- Content: MDX in apps/web/content/resources.
- Tests: Vitest (packages, with Miniflare/workers pool for D1), Playwright for key flows.

## Auth rules (target, not built yet)

- Google is the only sign-in on the web; Sign in with Apple is added for iOS later.
- Authorization code + PKCE (S256), state and nonce, all generated with crypto.getRandomValues
  and crypto.subtle. No auth libraries, no Node crypto.
- Verify Google ID tokens: RS256 signature against Google's JWKS (cached), iss, aud, exp, nonce,
  email_verified.
- Sessions: random 32-byte token in an HttpOnly, Secure, SameSite=Lax cookie; only its SHA-256
  hash is stored in D1 sessions. 30-day rolling expiry. Origin check on every mutating request.
- Secrets (GOOGLE_CLIENT_SECRET, COOKIE_KEY) live in Wrangler secrets, never in code.

## Design: Warm notebook (暖調筆記)

- ink #2E2219 (dark #F3E9DC), paper #FBF4EA (dark #17110C), paper-2 #F3E6D3 (dark #221A13)
- terracotta #D9683C (dark #E8835A): path dots, tiles, marks, large headings only
- terracotta-strong #B4502A (dark #F09A73): buttons with white text and links (passes AA)
- honey #F6C85F (highlighter, always with ink text), kraft #C9A27A (dark #6B5440): grid, dividers
- Noto Sans TC (headings 700, body 400) + Inter for Latin/numbers; body 16–17px, line-height 1.75
- Motifs: faint kraft graph-paper grid, honey highlighter swipe behind one phrase, notebook margin line
- Light and dark mode; 44px touch targets; visible focus; WCAG AA contrast

## Conventions

- Small, reviewable changes. Explain the plan before large edits.
- Domain logic goes in packages/core with unit tests, not in components.
- Server components by default; client components only for interaction.
- Every data access function takes userId; add a test that user B cannot read user A's data.
- Mobile-first layouts; test at 375px and 1280px.
- Readers are worldwide and pages are prerendered once, so there is no server-side "today".
  Any calendar-day logic uses the viewer's own zone via src/core/today.ts. Never assume
  Asia/Taipei, and never derive a day from a UTC timestamp.
- A colour that inverts between light and dark cannot carry fixed text on it. Use the
  --text-on-accent and --ink-on-honey tokens rather than text-white, or dark mode fails AA.

## Commands

- pnpm dev | pnpm build | pnpm test | pnpm lint | pnpm typecheck | pnpm e2e
- pnpm check:copy (banned words and key parity across locales)
- pnpm preview (builds ./out and serves it with wrangler, as Cloudflare will)
- pnpm lighthouse (mobile, against a running preview: `pnpm lighthouse http://127.0.0.1:8787`).
  Run it against the preview, never `next dev`: the dev server ships unminified bundles and
  a score from it means nothing.
- Deploys happen on Cloudflare's side, from git. There is no `pnpm deploy`.

## Done means

Build, lint, typecheck and tests pass; `pnpm preview` serves it the way Cloudflare will;
no console errors; every string present in both locales; works in light and dark at 375px.
`pnpm e2e` covers the whole loop and runs axe on every page in both locales and both colour
schemes; `pnpm lighthouse` reaches 90 on every category on mobile.

Two traps this design keeps setting, both caught by the axe run rather than by eye:
terracotta-strong as *text* does not reach AA on paper-2, so a link inside a Card is ink
with an underline; and plain terracotta as text only passes as large text, so anything
under about 19px uses terracotta-strong.

# Cloudflare setup (one time)

Clear Path deploys as **static assets on Cloudflare**, wired up through Cloudflare's own
Git integration (Workers Builds). Cloudflare clones the repo, runs the build and deploys.

- `main` → production
- every other branch, and every pull request → its own preview URL, posted on the PR
- **no Cloudflare API token lives in GitHub**; GitHub Actions only runs checks

## Before you start

Nothing to install. You need the GitHub account that owns
`peggy1213-create/manifestation` and a Cloudflare account.

## Steps in the Cloudflare dashboard

1. Sign in at <https://dash.cloudflare.com> and pick your account.
2. In the sidebar open **Compute (Workers)** (older accounts: **Workers & Pages**).
3. Click **Create**, choose the **Workers** tab, then **Import a repository**.
4. Click **GitHub** and **Connect GitHub**. Authorise the Cloudflare Workers &
   Pages app, choose **Only select repositories**, and pick
   **peggy1213-create/manifestation**. Then **Install & Authorize**.
5. Back in Cloudflare, select the `manifestation` repository.
6. Fill in the build configuration:

   | Field                  | Value                                          |
   | ---------------------- | ---------------------------------------------- |
   | Project name           | `clearpath`                                    |
   | Production branch      | `main`                                         |
   | Build command          | `pnpm build`                                   |
   | Deploy command         | `npx wrangler deploy` (the default — leave it) |
   | Build output directory | `out`                                          |
   | Root directory         | `/` (leave empty)                              |

7. Add one build **environment variable**: `NODE_VERSION` = `22`.
   (`.nvmrc` also says 22; set the variable so the build does not fall back to
   an older default.)
8. Click **Save and Deploy** (or **Create and deploy**).

Cloudflare installs with pnpm automatically because `pnpm-lock.yaml` is committed,
then runs `pnpm build`, which writes `out/`, which `wrangler deploy` uploads using
`wrangler.jsonc`. That file has **no `main`**, so nothing but static files is served.

`wrangler.jsonc` also carries `build.command`, so `wrangler deploy` runs `pnpm build`
itself. The deploy therefore works even if the dashboard's Build command field is
empty — leaving it empty is what made the first deploy fail with
`assets.directory ... does not exist`. Set the field anyway; the two together just
mean a missed field cannot break the deploy.

The `name` in `wrangler.jsonc` must match the Worker the import created, or
`wrangler deploy` quietly creates a second, unconnected Worker.

Non-production branches are deployed with `npx wrangler preview`, not
`wrangler deploy`. That command refuses to run unless the config has a
`previews` block, so `wrangler.jsonc` carries an empty one. Without it every
branch build fails and no preview URL is ever posted on the pull request.

## Turn on branch and PR previews

After the first production deploy, in the Worker's own page:

1. **Settings → Build** → make sure non-production branch builds are **enabled**
   (this is where you can also limit which branches build).
2. **Settings → Domains & Routes** → make sure **Preview URLs** are enabled, and
   that your account has a `workers.dev` subdomain. Without the subdomain there
   is nowhere to host a preview, and previews stay silent.

With both on, every push to a branch builds a _version_ rather than a deployment,
gets a URL like `https://<version-prefix>-clearpath.<your-subdomain>.workers.dev`,
and Cloudflare posts it on the pull request. Open that link on your phone.

## What this setup cannot do

`next.config.ts` uses `output: 'export'`, so there is **no server runtime**: no D1,
no R2, no OAuth, no API routes. Storage is browser-local (`src/storage`). Moving to
a Worker with D1 means adding `main` back to `wrangler.jsonc`, switching to
`@opennextjs/cloudflare`, and dropping `output: 'export'` — see `CLAUDE.md`.

## If the preview URL does not appear on the PR

- Check the build log under **Workers → clearpath → Deployments / Builds**.
- Confirm the Cloudflare GitHub App still has access to the repository
  (GitHub → Settings → Applications → Cloudflare Workers and Pages).
- Confirm a `workers.dev` subdomain exists; preview URLs depend on it.

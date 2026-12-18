# Branches and environments

One name per stage, used the same way in every tool.

| Stage | Git branch | Vercel environment | URL | Neon branch | Clerk instance |
|---|---|---|---|---|---|
| **Production** | `main` | Production | https://manifesto-orcin.vercel.app | `main` (default branch) | Development *for now* (see below) |
| **Develop** | `develop` | Preview (branch domain) | https://manifesto-develop.vercel.app | `preview/develop` | Development |
| **Feature** | `feature/<name>` | Preview (per deployment) | the PR's Vercel preview link | `preview/feature/<name>` | Development |
| **Local** | any | — | http://localhost:3000 | a Neon dev branch or PGlite | Development |
| **CI** | any | — | — | none: Postgres container or PGlite | Development |

## The flow

```
feature/<name> ──PR──▶ develop ──PR (release)──▶ main
      │                   │                        │
      ▼                   ▼                        ▼
  preview deploy     manifesto-develop        production deploy
  + Neon branch      + Neon preview/develop   + Neon main
```

1. **Start work.** `git switch develop && git pull && git switch -c feature/<name>`
2. **Push and open a PR into `develop`.** CI (`checks`), E2E (`e2e`) and a Vercel preview run. Smoke checks the preview.
3. **Merge into `develop`** with *Squash and merge*. The branch is deleted automatically. `develop` redeploys to https://manifesto-develop.vercel.app.
4. **Release.** Open a PR from `develop` into `main`, then merge it with a **merge commit**, not a squash, so `main` and `develop` keep the same history. Production redeploys and Smoke checks it.
5. **Hotfix** (rare). Branch `hotfix/<name>` from `main`, open a PR into `main`, then merge `main` back into `develop`.

Guard rails:
- `main` and `develop` are protected: changes go through a PR, with `checks` and `e2e` green.
- `main` also requires `release-source`, which accepts PRs only from `develop` or `hotfix/*`.
- `develop` is the default branch, so new PRs target it automatically.
- The pre-push hook runs `npm run verify` locally.

## Databases (Neon)

- The Vercel-managed Neon store (`neon-aquamarine-castle`) is connected to Production and Preview.
- **Preview branching is on.** Every preview deployment gets its own copy-on-write Neon branch, created from `main`. The build command (`npm run db:migrate && npm run build`) migrates that branch, never production.
  - Branches are removed along with their deployments.
  - A new preview branch starts with a copy of production data. Keep that in mind once real people use the app.
- Production deployments use the Neon default branch (`main`). Migrations reach it only when a release merges.
- Automated tests never touch Neon: they run against a Postgres container in CI and against PGlite locally.

## Auth (Clerk)

One Clerk application has two instances:
- **Development** (`pk_test_…`): used by Preview, Local and CI.
- **Production** (`pk_live_…`): for Production. Clerk only issues it for a domain you own, so Production also uses the Development instance until there is a custom domain.

To move Production onto its own instance:
1. Add the domain in Vercel.
2. Create the Clerk production instance for that domain and add Clerk's DNS records.
3. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` for **Production only** in Vercel.

Preview stays on Development. Users are separate per instance.

## Where each setting lives

| Setting | Where |
|---|---|
| Production branch `main` | Vercel → Project → Settings → Git |
| `develop` domain | Vercel → Project → Settings → Domains (`manifesto-develop.vercel.app`, git branch `develop`) |
| Preview branching | Vercel → Storage → `neon-aquamarine-castle` → Settings → Deployments configuration → **Preview** |
| Env vars | Vercel → Project → Settings → Environment Variables (Production / Preview) |
| Branch protection, default branch, auto-delete | GitHub → Settings → Branches / General |
| CI secrets | GitHub → Settings → Secrets and variables → Actions (see `docs/TESTING.md`) |

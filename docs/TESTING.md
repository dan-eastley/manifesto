# Testing

Five layers, cheapest first. Each catches what the one before can't.

| Layer | What | Where | Runs |
|---|---|---|---|
| 1. Static | Prettier, ESLint, `tsc` | whole repo | pre-push hook, CI |
| 2. Unit + service + component | Rules, scoring, cadence, prompts; services against real Postgres (PGlite, real migrations); UI primitives and dialogs rendered in jsdom with Testing Library | `tests/unit`, `tests/services`, `tests/components` | pre-push hook, CI |
| 3. API (SIT) | Every tRPC procedure: auth, membership, isolation between manifestos, orientation/invites, HTTP contract (status codes, no leaked detail), realtime channel auth | `tests/api` | pre-push hook, CI |
| 4. Browser e2e | One spec per use case (UC-01…UC-22) driving the real UI in Chromium, signed in through Clerk, plus an axe-core accessibility audit of every main screen (`@a11y`) | `e2e/specs` | on demand, CI (`E2E` workflow) |
| 5. Smoke | Signed-out, read-only checks of a live deployment | `e2e/specs/smoke.spec.ts` | after every Vercel deploy + daily (`Smoke` workflow) |

Plus a bundle budget (`npm run check:bundle`, after a build; CI runs it) that fails when a route's first-load JavaScript grows past its limit in `scripts/check-bundle.mjs`, and Dependabot (weekly npm, monthly Actions) to keep dependencies patched.

## Day to day

```bash
npm run verify        # layers 1–3 (~30s). The pre-push hook runs this for you.
npm run test:e2e      # layer 4: builds the app, serves it on :3100, runs every use case
npm run test:e2e -- --grep @UC-07      # one use case
npm run test:e2e -- --grep @a11y       # accessibility audit only
npm run test:e2e -- e2e/specs/uc08-daily-reflection.spec.ts
npm run test:e2e:ui   # Playwright's UI mode: pick and watch tests one by one
npm run e2e:report    # open the last HTML report (traces, screenshots, video on failure)
PLAYWRIGHT_BASE_URL=https://manifesto-orcin.vercel.app npm run test:smoke   # layer 5 against prod
```

The hook is installed by `npm install` (`core.hooksPath=.githooks`). Bypass in an emergency with `git push --no-verify`. CI still runs everything.

## Browser suite setup (once)

1. `npx playwright install chromium`
2. Create `.env.e2e.local` (gitignored) with the **development** Clerk instance's keys:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   ```
   Clerk Dashboard → API keys. Use `pk_test_`/`sk_test_` keys only: the suite signs up throwaway users.

### How it stays safe

- **Its own database.** Locally the app runs against in-memory PGlite (`e2e/db-server.ts`), and in CI against a Postgres service container. The app switches to node-postgres only for `localhost` URLs (`db/client.ts`), so it **never touches Neon**: not production, not previews.
- **Throwaway users.** Every address is `manifesto-e2e-…+clerk_test@example.com`. Clerk's test mode sends no email and accepts code `424242`. Teardown deletes every user carrying that marker.
- **Smoke is read-only.** No sign-in, no writes. Safe against production.

### Writing a spec

- Use `test` from `e2e/app.ts`. The `solo` fixture gives a signed-in, oriented user. `couple` gives two partners in one manifesto, each in their own browser.
- Select by role and the app's own copy: `ui(page).button(t("editor.save"))`. Anything that navigates is a link, so use `ui(page).link(...)` for it. Copy changes then flow into the suite automatically, and a missing accessible label fails the test (a free a11y check).
- Tag the describe block with its use case (`{ tag: "@UC-07" }`) so `--grep` works.
- Helpers: `addNode`, `plantChain`, `chooseAuthor`, `beginCheckin`, `growth`, `startManifesto`, `joinManifesto`.

### Component tests

Files under `tests/components` start with `// @vitest-environment jsdom` and import `tests/helpers/component-setup.ts`. That file stubs the icon set and `next/navigation`, and exports `router` for asserting navigation. React Native Web renders real DOM, so query by role as in the browser suite.

### What the browser suite doesn't cover (and where it is covered)

- **UC-19 Overdue:** needs the server clock moved forward days. Covered by `tests/services/checkins.test.ts` ("home overview… gentle overdue").
- **UC-18 live presence:** rides on Pusher, which the suite runs without. The fallback (refetch on navigation), last-write-wins and tracing are covered in the browser. Presence rules are covered in `tests/services/acceptance.test.ts`.
- **Invite expiry / own code / already a member:** unreachable or slow in the UI. Covered in `tests/api/orientation.test.ts`.

## CI/CD

Branches and environments are mapped in [`ENVIRONMENTS.md`](ENVIRONMENTS.md).

```
push feature/x ─▶ pre-push hook (verify)
PR → develop   ─▶ CI "checks" + E2E "e2e" + Vercel preview (own Neon branch) ─▶ Smoke
merge          ─▶ develop deploy (manifesto-develop.vercel.app)              ─▶ Smoke
PR develop → main ─▶ checks + e2e + release-source
merge          ─▶ production deploy (manifesto-orcin.vercel.app)             ─▶ Smoke
```

Repository settings this relies on:

| Setting | Where | Value |
|---|---|---|
| `CLERK_SECRET_KEY` | GitHub → Settings → Secrets → Actions | dev instance `sk_test_…` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | GitHub → Settings → Variables → Actions | dev instance `pk_test_…` |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | GitHub secret, from Vercel → Project → Settings → Deployment Protection → Protection Bypass for Automation | lets Smoke reach preview URLs |
| Branch protection on `develop` | GitHub → Settings → Branches | require PRs, and status checks `checks` and `e2e` |
| Branch protection on `main` | GitHub → Settings → Branches | require PRs, and status checks `checks`, `e2e` and `release-source` |

Until the Clerk keys exist, the E2E workflow skips with a warning rather than failing.

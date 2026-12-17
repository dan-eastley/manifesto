# Manifesto

A calm, shared space where two people grow a living picture of their life together (**Horizons → Paths → Roots**) and tend it with gentle check-ins.

The build spec is `Blueprint.v1.4.md`, a delta over `Blueprint.v1.3.md`, over `Blueprint.v1.2.md` (UI/UX), itself over `Blueprint.v1.1.md` (with v1.0 inherited by reference; see `CLAUDE.md`).

## Stack
Next.js 15 (App Router) · React Native primitives via react-native-web + NativeWind · tRPC 11 + TanStack Query · Drizzle ORM on Neon Postgres · Clerk (email code) · Pusher Channels (optional realtime) · Vitest + PGlite.

## Layout
```
app/            routes (thin) + API: /api/trpc, /api/realtime/auth
ui/             screens, shell, components (RN primitives; no next/* outside ui/platform)
server/         tRPC routers → services (the ONLY code that mutates data) → events → realtime
db/             Drizzle schema, migrations, seed (Appendix A)
config/         constants, cadence, questions, validation, locale (all copy)
tests/          unit, service and API tests against real Postgres (PGlite)
e2e/            Playwright browser suite (one spec per use case) + smoke
docs/           VERCEL_SETUP.md, ACCEPTANCE.md
DECISIONS.md    calls made where the Blueprint was open
```

## Commands
`npm run dev` · `npm run verify` (format + lint + types + tests) · `npm run test:e2e` · `npm run test:smoke` · `npm run build` · `npm run db:migrate` · `npm run db:seed`

Testing layers, CI and how to run one use case at a time: [docs/TESTING.md](docs/TESTING.md).

## Deploy
See [docs/VERCEL_SETUP.md](docs/VERCEL_SETUP.md).

## On your phone

Manifesto installs like an app from the browser. There's nothing to download from an app store.

- **iPhone (Safari):** open the site, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the site, tap **⋮**, then **Add to Home screen** (or **Install app**).

It opens full-screen with its own icon. It still needs a connection.

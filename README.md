# Manifesto

A calm, shared space where two people grow a living picture of their life together (**Horizons → Paths → Roots**) and tend it with gentle check-ins.

The build spec is `Blueprint.v1.1.md` (with v1.0 inherited by reference; see `CLAUDE.md`).

## Stack
Next.js 15 (App Router) · React Native primitives via react-native-web + NativeWind · tRPC 11 + TanStack Query · Drizzle ORM on Neon Postgres · Clerk (email code) · Pusher Channels (optional realtime) · Vitest + PGlite.

## Layout
```
app/            routes (thin) + API: /api/trpc, /api/realtime/auth
ui/             screens, shell, components (RN primitives; no next/* outside ui/platform)
server/         tRPC routers → services (the ONLY code that mutates data) → events → realtime
db/             Drizzle schema, migrations, seed (Appendix A)
config/         constants, cadence, questions, validation, locale (all copy)
tests/          unit + service tests against real Postgres (PGlite)
docs/           VERCEL_SETUP.md, ACCEPTANCE.md
DECISIONS.md    calls made where the Blueprint was open
```

## Commands
`npm run dev` · `npm test` · `npm run typecheck` · `npm run lint` · `npm run build` · `npm run db:migrate` · `npm run db:seed`

## Deploy
See [docs/VERCEL_SETUP.md](docs/VERCEL_SETUP.md).

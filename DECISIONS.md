# Decisions

These are the calls made where the Blueprint (v1.2 over v1.1, plus v1.0 by reference) was silent or left open (Appendix F). Each one is a default and is easy to change. The **Where** column shows where it lives.

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| 1 | Realtime provider (F#1) | **Pusher Channels**, behind a `Publisher` adapter. It is optional, with fallback to refetch-on-focus. | Managed and works on Vercel serverless, which has no long-lived sockets. Swappable for Ably or Liveblocks. | `server/realtime/publisher.ts` |
| 2 | What goes over realtime | A **signal only** (`type`, `nodeId`, `author`, `at`). There are no names, text, growth or scores. Clients refetch. | §9: the content is intimate, so it never goes to a third party. | `server/events.ts` (`toSignal`) |
| 3 | Presence (F#2) | 30 s heartbeat while editing, 90 s client timeout, and an explicit stop on leave. It is advisory only and never locks. | §4.9: awareness, not control. | `config/constants.ts` |
| 4 | Conflicts (F#3) | **Field-level last-write-wins.** Only changed fields are sent and written, and each edit is traced. | Two partners editing different fields both keep their work. | `server/services/nodes.ts` |
| 5 | Trends (F#8) | A 28-day window against the previous 28 days. The shape is 8 weekly buckets. The **deadband is ±0.25**, on a normalised −2…+2 scale (Σweighted / Σmultiplier). | Keeps Sprouting = 0 as the baseline whatever the layer mix. Shows shape only: no arrows, numbers or axes. | `server/services/scoring.ts` |
| 6 | Due and periods | Calculated on the person's **local date** (IANA tz from the device). Period buckets are calendar-aligned. Due = last check-in + cadence, or "ready" from the day the layer was first planted. Overdue = a further full cadence late. | Avoids midnight-UTC surprises, and is gentle by default. | `server/services/cadence.ts` |
| 7 | Re-checking in a period | **Upsert** per (entry, level, voice, period). The latest answer wins, so there's no duplicate scoring. | The "daily ceiling" in UC-08. | `checkins` unique index |
| 8 | Who reviews what | A member reviews the Together entries plus their own Personal ones. **Together** reviews Together entries only. Mismatch and divergence prompts need two voices. | Equality, and no judging of a partner's personal items. | `server/services/checkins.ts` |
| 9 | Prompt rules | Mismatch = the two members rate the same entry differently in the same period (any difference; never for Together). Wilting = ≤ −1. Thriving = +2 (celebrate). Answer-triggered prompts come from the question config. Divergence = one series rising while the other softens. All are optional and dismissible. | §2.10, UC-12, UC-13. | `server/services/prompts.ts`, `config/questions.ts` |
| 10 | Activity | Adds `joined` and `checked_in` actions, plus a `changes` JSON (fields, cascade count, level). Snapshots of name and type survive removal. | B11 and UC-16 show joins and completed check-ins. | `db/schema.ts` |
| 11 | Identity | `users.id` is the **Clerk user id** (text). Email comes from Clerk on first sign-in. | There is one source of auth truth, and no mapping table. | `db/schema.ts` |
| 12 | Invites | An `invites` table: 8 characters from an unambiguous alphabet, shown as `XXXX-XXXX`. Single-use, 5-day TTL. Regenerating revokes the old code. The QR encodes the same code. | §7. | `server/services/invites.ts` |
| 13 | Seed time values | Horizons 10 years (shared) and 5 years (personal); Paths 6 months; Roots every 1 day. | Appendix A gives no values, so these are mid-range defaults. | `db/seed-data.ts` |
| 14 | Seed people | "Sam" and "Jo", overridable via `SEED_*` env vars. | Neutral names for the Appendix A couple. | `db/seed.ts` |
| 15 | Seasonal voice | Seasonal defaults the active author to **Together** when paired. You can switch it. | §2.9: "a moment to reflect together". | `CheckinsHubScreen` |
| 16 | Overdue notice | Shown once per app open (browser session), dismissible, never blocking. | UC-19. | `HomeScreen` |
| 17 | Drafts | Unfinished check-ins are saved on the device (`localStorage`) per level and voice, with resume or start over. | B9: resume-safe, with nothing sent until you finish. | `CheckinFlowScreen` |
| 18 | Copy (F#6) | Wireframe wording is verbatim; other copy is written in the same voice. All copy is in `config/locale/en.ts`. | The final copy deck is still open. | `config/locale/en.ts` |
| 19 | Native app | Screens are React Native primitives rendered via react-native-web. Navigation sits behind `ui/platform/nav.ts`, so Expo Router can mount the same screens later. | §3: web first, native-ready. | `mobile/README.md` |

## v1.2 — UI/UX refresh

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| v1.2-1 | "Onboarding" → "Orientation" | Renamed everywhere: route `/orientation` (old `/onboarding` redirects), screen, service, tRPC router, locale keys, tests. The database never used the word, so there's no migration. Published Blueprints v1.0 and v1.1 keep the old word. | "Onboarding" read as corporate; Orientation is an outdoor word for finding your bearings. | `app/orientation`, `server/services/orientation.ts` |
| v1.2-2 | Merging statement + implication | **Column dropped.** `nodes.implication` is removed by migration `0001_drop_implication`; existing text in it is discarded, not merged. The seed's Horizon implication text is now the second bullet line of each statement. | The app is not live yet (2026-12-17), so there is no user data to preserve. This also means previews running `db:migrate` against the shared database is acceptable for now; revisit (e.g. Neon branch per preview) before launch. | `db/schema.ts`, `db/migrations/0001_drop_implication.sql`, `db/seed-data.ts` |
| v1.2-3 | Bullet storage | Points are stored as newline-separated text in the existing columns. Leading `•`, `-` and `*` are stripped on read; empty points are dropped on save. | No schema change; old prose shows as a single point. | `ui/components/primitives.tsx` (`toBullets`) |
| v1.2-4 | Harmony | Counts of live Horizons / Paths / Roots: Together, then per member (solo: Personal). Counts only — no percentages, scores or per-person colours. | §0 equality and "never a verdict"; answers v1.1 §2.3's signal by showing, not judging. | `TreeScreen` (`Harmony`) |
| v1.2-5 | Where Activity lives | A collapsible section at the foot of the Manifesto page, closed by default. `/activity` redirects to `/manifesto?section=activity`, which opens it and scrolls to it. | Keeps the tab bar to four; old links still work. | `app/(app)/activity/page.tsx`, `ui/components/ActivityFeed.tsx` |
| v1.2-6 | Primer placement | Shown once at the end of Orientation (Start and Join), skippable, and reopenable from Settings → How Manifesto works. Not tracked server-side. | Lightweight; the Settings entry covers anyone who skipped it. | `ui/components/Tutorial.tsx` |
| v1.2-7 | Type and tokens | Fraunces (titles) + **Figtree** (sans). Existing token names are remapped to the new palette, so screens restyle without class churn. | Figtree pairs well with Fraunces and is legible at small sizes. | `tailwind.config.cjs`, `app/layout.tsx` |
| v1.2-8 | Time slider on web | A native `<input type="range">`, bounded by the layer's min/max, with `aria-valuetext` such as "5 years". A native build would swap in a RN slider behind the same props. | Keyboard and screen-reader support for free. | `ui/components/Slider.tsx` |
| v1.2-9 | Save & add another | Only for new entries. It keeps ownership, owner and time value, clears name and prompts, and stays on the editor under the same parent. | Quick entry of siblings without losing context. | `NodeEditorScreen` |


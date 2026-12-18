# Decisions

These are the calls made where the Blueprint (v1.2 over v1.1, plus v1.0 by reference) was silent or left open (Appendix F). Each one is a default and is easy to change. The **Where** column shows where it lives.

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| 1 | Realtime provider (F#1) | **Pusher Channels**, behind a `Publisher` adapter. It is optional, with fallback to refetch-on-focus. | Managed and works on Vercel serverless, which has no long-lived sockets. Swappable for Ably or Liveblocks. | `server/realtime/publisher.ts` |
| 2 | What goes over realtime | A **signal only** (`type`, `nodeId`, `author`, `at`). There are no names, text, growth or scores. Clients refetch. | §9: the content is intimate, so it never goes to a third party. | `server/events.ts` (`toSignal`) |
| 3 | Presence (F#2) | 30 s heartbeat while editing, 90 s client timeout, and an explicit stop on leave. It is advisory only and never locks. | §4.9: awareness, not control. | `config/constants.ts` |
| 4 | Conflicts (F#3) | **Field-level last-write-wins.** Only changed fields are sent and written, and each edit is traced. | Two partners editing different fields both keep their work. | `server/services/nodes.ts` |
| 5 | Trends (F#8) — *shape superseded by v1.3-1* | A 28-day window against the previous 28 days. The shape is 8 weekly buckets. The **deadband is ±0.25**, on a normalised −2…+2 scale (Σweighted / Σmultiplier). | Keeps Sprouting = 0 as the baseline whatever the layer mix. Shows shape only: no arrows, numbers or axes. | `server/services/scoring.ts` |
| 6 | Due and periods | Calculated on the person's **local date** (IANA tz from the device). Period buckets are calendar-aligned. Due = last check-in + cadence, or "ready" from the day the layer was first planted. Overdue = a further full cadence late. | Avoids midnight-UTC surprises, and is gentle by default. | `server/services/cadence.ts` |
| 7 | Re-checking in a period | **Upsert** per (entry, level, voice, period). The latest answer wins, so there's no duplicate scoring. | The "daily ceiling" in UC-08. | `checkins` unique index |
| 8 | Who reviews what | A member reviews the Together entries plus their own Personal ones. **Together** reviews Together entries only. Mismatch and divergence prompts need two voices. | Equality, and no judging of a partner's personal items. | `server/services/checkins.ts` |
| 9 | Prompt rules | Mismatch = the two members rate the same entry differently in the same period (any difference; never for Together). Wilting = ≤ −1. Thriving = +2 (celebrate). Answer-triggered prompts come from the question config. Divergence = one series rising while the other softens. All are optional and dismissible. | §2.10, UC-12, UC-13. | `server/services/prompts.ts`, `config/questions.ts` |
| 10 | Activity | Adds `joined` and `checked_in` actions, plus a `changes` JSON (fields, cascade count, level). Snapshots of name and type survive removal. | B11 and UC-16 show joins and completed check-ins. | `db/schema.ts` |
| 11 | Identity | `users.id` is the **Clerk user id** (text). Email comes from Clerk on first sign-in. | There is one source of auth truth, and no mapping table. | `db/schema.ts` |
| 12 | Invites | An `invites` table: 8 characters from an unambiguous alphabet, shown as `XXXX-XXXX`. Single-use, 5-day TTL. Regenerating revokes the old code. The QR encodes the same code. | §7. | `server/services/invites.ts` |
| 13 | Seed time values | Horizons 10 years (shared) and 5 years (personal); Paths 6 months; Roots every 1 day. | Appendix A gives no values, so these are mid-range defaults. | `db/seed-data.ts` |
| 14 | Seed people | "Sam" and "Jo", overridable via `SEED_*` env vars. | Neutral names for the Appendix A couple. | `db/seed.ts` |
| 15 | Seasonal voice — *superseded by v1.3-6* | Seasonal defaults the active author to **Together** when paired. You can switch it. | §2.9: "a moment to reflect together". | `CheckinsHubScreen` |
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


## v1.3 — Check-In and look-and-feel round

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| v1.3-1 | Trend shape (revisits F#8) | One point per Check-In session: entries that share level, voice and timestamp. Each point is the normalised mean. The last 12 are shown, read from up to 365 days back. The direction window (28 days, ±0.25) is unchanged. | Asked for directly: "a line with one point per Check-In, going up or down". Weekly buckets left gaps and looked broken with sparse data. | `server/services/scoring.ts`, `config/constants.ts` (`TREND`), `ui/components/Sparkline.tsx` |
| v1.3-2 | What a "past Check-In" is | Its `checked_in` activity row. The detail view reads the entries that share that row's level, voice and timestamp. Re-checking in the same period overwrites (DECISIONS #7), so the older session then shows "updated by a later Check-In". | Needs no new table or migration, and the history list is just filtered Activity. | `server/services/checkins.ts` (`checkinHistory`, `checkinHistoryDetail`) |
| v1.3-3 | History talking points | Re-derived from the stored answers and partner entries. Divergence is not replayed, because it reflects the trend at the time. | Talking points aren't stored. Re-deriving them keeps one rule set. | same |
| v1.3-4 | Blockers | Nothing / Time / Energy / Motivation / Circumstance. "Each other" and its prompt are removed. Old answers with retired keys are hidden in history. | "This isn't a blame culture." | `config/questions.ts` |
| v1.3-5 | Consistency options | The keys become `consistent` / `slippage` / `rarely`, with the same scores as before. Old stored keys are ignored on display. | Wording asked for; the app isn't live, so nothing is migrated. | `config/questions.ts` |
| v1.3-6 | Choosing the voice | The hub asks "How are you checking in?" when paired: Together, or just {name}. It sets the active author. Seasonal no longer forces Together. | Asked for: allow checking in together or personally, and make it clear which. | `CheckinsHubScreen` |
| v1.3-7 | Seasonal "balance" question | Skipped for Personal Horizons. | "Is this shared fairly between us?" doesn't apply to one person's Horizon. | `CheckinFlowScreen` (`buildSteps`) |
| v1.3-8 | Remembered UI state | `localStorage` (`manifesto:ui:*`), per device. Not synced. | Lightweight, and the right scope for "how I left it". | `ui/lib/persist.ts` |
| v1.3-9 | Palette | Sampled from landscape #5: paper #FFF1D3, sage #C9CB8E (secondary), sage-deep #B4B97A (primary), moss #2A5859, ink #0D313C. It is one JSON file shared by Tailwind and inline SVG colours. | Asked for: "two shades of button… sampled from the landscape". | `config/palette.json` |
| v1.3-10 | Install on phone — *icons superseded by v1.4-2* | A web app manifest and icons (from plant 7_6), plus Apple web-app metadata. **No service worker**, so nothing works offline. | Asked for: an installable website, not a native app. A service worker would add caching risk for little gain while the app needs the network. | `app/manifest.ts`, `public/icons`, `app/apple-icon.png` |
| v1.3-11 | Growth icons — *superseded by v1.4-1* | Placeholders (sage squares) until an on-brand set exists. | The emoji were off brand. | `ui/components/GrowthScale.tsx` |

## v1.4 — Icon and identity round

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| v1.4-1 | Icon pack | Lucide (`lucide-react-native`, which uses the existing `react-native-svg`). One semantic name → glyph map; all icons are dark green #1A484D. The mapping was proposed and approved before the swap. | Asked for: one standard pack, coloured from the landscape. | `ui/components/icons.tsx` |
| v1.4-2 | App mark and icons | `tree-deciduous`, white, on an olive → dark-green gradient. PWA, Apple and favicon PNGs are rendered from `ui/svg/logo.svg`. | Asked for: "a nice looking icon on the phone". | `ui/components/Logo.tsx`, `ui/svg/logo.svg`, `public/icons`, `app/icon.png`, `app/apple-icon.png` |
| v1.4-3 | Sign-in tagline | One line plus three statements (aim, tend, talk). The separate privacy line is folded into "private" in the tagline. | Asked for: a single tagline and three USPs. | `config/locale/en.ts` (`welcome`) |
| v1.4-4 | SVG imports in `tsc` | `types/assets.d.ts` declares `*.svg`, so CI typechecks before Next generates `next-env.d.ts`. | CI failed on the v1.3 PR without it. | `types/assets.d.ts` |

## Polish round (unslop)

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| P-1 | Tab bar | A full-width bar fixed to the bottom edge, with four identical circle tabs. The landscape ends at the bar's top edge (`html:has(#tabbar) body::before`), and pages have deeper bottom padding so the meadow shows at the end. | Asked for: matching tabs, a full-width bar, and more flowers visible. | `ui/shell/TabBar.tsx`, `app/globals.css`, `ui/components/primitives.tsx` |
| P-2 | Letter case | Buttons and small labels are sentence case without wide tracking. This replaces the v1.2 "ALL CAPS letter-spaced buttons". Domain terms keep their capitals (Horizon, Check-In, Manifesto). | Uppercase tracked labels read as template UI. | `ui/components/primitives.tsx` and screens |
| P-3 | Copy style | No em dashes, no trailing full stops on short strings (multi-sentence paragraphs keep them), no "journey", and no typed arrows (buttons carry icons). | Polish pass approved by the user. | `config/locale/en.ts` |
| P-4 | Home title | Today's date (e.g. "Thursday 17 December") instead of "Welcome back". The first-run title is "Your Manifesto". | Greeting headlines say nothing about the page. | `ui/screens/HomeScreen.tsx` |
| P-5 | Harmony table | Plain numbers in rows divided by hairlines, with zeros muted. No filled pills. | Counts read as quiet text, not buttons. | `ui/screens/TreeScreen.tsx` |
| P-6 | "How we're growing" | "Us" is drawn as a small landscape across the card. "The line" (Sprouting) is the horizon, with golden-hour sky above and meadow below; growth rises as a moss hill, and the latest Check-In is a gold sun. Together and each person follow as quieter hills. Still shape only: no axes, numbers or arrows. | Asked for a polished standout in the landscape colours. | `ui/components/Sparkline.tsx`, `ui/screens/HomeScreen.tsx` |
| P-7 | Harmony share bar | One rounded bar above the table, split Together / Personal, with matching swatches on the column headers. Colour marks the kind (Together: pine to moss, Personal: sunset to coral), never a person, per v1.2 "never a colour per person". The same Together/Personal colours are used on the growth hills. | Same request; it keeps Harmony counts-only. | `ui/components/ShareBar.tsx`, `ui/screens/TreeScreen.tsx` |
| P-8 | Header bar | A full-width surface band with a hairline under it, matching the tab bar. The author pill sits on paper. Room is left top right for a help icon later. | Asked for: a subtle full-width header background. | `ui/shell/Header.tsx` |
| P-9 | Landscape colours | Sampled from landscape #5 and added to the palette: sunset #F5AC8A, coral #D48370, gold #ECB954, meadow #CBB46B, pine #457774. Used only inside the two data moments. | Keeps the chrome quiet while the data carries colour. | `config/palette.json` |
| P-10 | One clear primary | Primary buttons are deep moss with cream text. Secondary stays sage, soft stays sage-soft. Previously primary (#B4B97A) and secondary (#C9CB8E) were nearly identical, so the next step was hard to spot. Buttons dim slightly when pressed. | Usability: one obvious next step per screen. | `ui/components/primitives.tsx` |
| P-11 | Removing looks different | A `danger` button (earth on earth-soft) is used only for Remove in the confirm sheet, so it never looks like the safe default. | Usability: destructive actions read apart. | `ui/components/primitives.tsx`, `ui/screens/NodeDetailScreen.tsx` |
| P-12 | Who's checking in | The Check-Ins hub picks Together / Just {name} with a compact segmented control and a single line explaining the choice, instead of three large cards above the Check-Ins. | Usability: the Check-Ins themselves stay in the first screen. | `ui/screens/CheckinsHubScreen.tsx` |
| P-13 | Small usability fixes | Onboarding clears the landscape at the bottom and shows a skeleton while loading, not a blank page. The invite shows one expiry line ("Single use · expires 22 Dec"). The invite page says "You're both here" once paired. Empty fields on a detail page link to the editor ("Add a few words"). The name placeholder matches the term being added. In a Check-In, Close uses a close icon, "Back one" is hidden on the first step, and the help button is 40px. Sign out is a quiet text button. Empty states no longer repeat their titles. | Usability audit (unslop, whole app). | Various |

## v1.5 — Home, wording and dialog round

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| v1.5-1 | Home card format | Each card has a title, then icon-led lines, then one action on its own row. The Check-Ins card lists every ready level. Begin starts the first, most frequent one. The overview now returns `checkin.ready` as a list. | Asked for: taller cards, with the action consistently at the bottom. | `ui/screens/HomeScreen.tsx`, `server/services/home.ts` |
| v1.5-2 | Activity colour | The landscape's pale green field (#C7CD93, `lime`) is used for Recent / Manifesto / Check-In Activity. Muted text drops to 3.8:1 on it, so inside a lime section secondary text uses moss-deep (6:1), through an `OnTint` context in the text primitives. | Asked for: "the light lime colour from the landscape background", while keeping AA contrast. | `config/palette.json`, `ui/components/primitives.tsx` |
| v1.5-3 | Data cards | Both chart cards are soft sage (#ECEBCC), with sage hairlines because the line colour disappears on it. Their series colours already matched (P-7), so only the card surface changed. | Asked for: the two graph cards to match. | `ui/components/primitives.tsx` (`Card tone="data"`), `HomeScreen`, `TreeScreen` |
| v1.5-4 | How / Why prompts | The statement prompt becomes "How {I'll \| we'll} live it". "Why it matters to {me \| us}" already names the why, so it keeps its label and gets a sharper helper. "Live it" is used rather than "do it" because the prompt fits a Horizon as well as a Root. | Asked for: the prompts to read as the How and the Why. | `config/locale/en.ts` |
| v1.5-5 | Dialogs | Centred on every screen size, over ink at 40% with a 4px backdrop blur. "Blue" in the request was read as "blur". | Asked for: no bottom anchoring, and a subtle blur. | `ui/components/Sheet.tsx` |
| v1.5-6 | Tutorial copy | One sentence and three statements per slide. Each statement says something already true in the app, such as the Check-In level descriptions and "one tap per Root". | Asked for: the same format as the sign-in screen. | `config/locale/en.ts`, `ui/components/Tutorial.tsx` |

## Delivery lifecycle

| # | Topic | Decision | Why | Where |
|---|---|---|---|---|
| L-1 | Branches | `feature/*` → `develop` → `main`, with `hotfix/*` → `main` for emergencies. `develop` is the default branch. Features merge with a squash and releases with a merge commit. Merged branches are deleted automatically. | The user asked for main and develop with a standard approach. Merge commits on release keep the two branches' histories aligned. | GitHub settings, `.github/workflows/release-source.yml` |
| L-2 | Environments | main = Vercel Production. develop = Preview at the stable domain `manifesto-develop.vercel.app`. Features = per-PR previews. The Hobby plan has no custom environments, so "develop" is a branch domain on Preview. | The user asked for consistent names across tools. | Vercel project domains |
| L-3 | Databases | Neon preview branching is on for the Vercel-managed store. Previews migrate their own copy-on-write branch, and production migrates only on release. Before this, previews shared, and migrated, the production database. | Previews must never change production. | Vercel → Storage → Neon |
| L-4 | Auth | Clerk Development for Preview, Local and CI. Clerk Production waits for a custom domain, which Clerk requires. Until then, Production also uses Development. | A Clerk production instance can't run on `*.vercel.app`. | `docs/ENVIRONMENTS.md` |
| L-5 | Analytics | Vercel Web Analytics is on for the project, and `<Analytics />` sits in the root layout. It counts page views and visitors only: no cookies and no custom events. | Basic usage numbers with no consent banner and no extra vendor. | `app/layout.tsx` |

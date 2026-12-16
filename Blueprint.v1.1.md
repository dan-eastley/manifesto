# Manifesto — Build Instructions (v1.1)

> **Changelog v1.0 → v1.1**
> - **Language restructure.** Executive Summary, Vision and Guiding Principles rewritten to be couple-focused and human. All system/build/architecture language moved to §3–§7 and the Appendices. The "high-performing team" P1–P10 framing relocated to **Appendix E — Design Rationale**.
> - **Multi-device model defined.** Same manifesto, multiple devices (own phones, shared tablet, web). §2.4 rewritten.
> - **Concurrent editing resolved.** Live "presence" notices ("Member is tending this Path…") + push-on-change + refetch-on-focus + pull-to-refresh. New §4.9.
> - **Check-in lifecycle defined.** No level set up ⇒ no check-in. Rhythm changes affect future only. Proactive check-ins allowed at any level. New §2.12.
> - **Check-in cadence is per-manifesto**, not per-member.
> - **Mismatch handling softened.** No forcing. A gentle, app-open-only "overdue" notice. "No one should be forced to talk."
> - **"Delete" → "Remove"** everywhere; removes are **soft deletes**. Viewing/restoring removed nodes is backlog.
> - **Trend sparkline simplified** — arrows removed; show trend shape only.
> - **Account/data lifecycle** acknowledged: legal/privacy text in Settings (content backlog); data export + account deletion in backlog.
> - **Check-in reminders** push notifications in backlog; app-open-only notice is the initial behaviour.
> - **Wireframes expanded** (Appendix B): all four UI states per screen, empty/large Tree, labelled growth scale, undo, presence, conversation-prompt summary, auth errors.

---

## Executive Summary

**Manifesto is a calm, shared space where two people say out loud what they're building together — and gently tend it, season after season.**

Most couples carry their hopes, their ground rules and their day-to-day promises only in their heads. They rarely sit in one place where both can see them, shape them, and check — honestly and without blame — whether they're still growing toward them.

Manifesto gives a couple that one place. Together they grow a living picture of their life: the long horizons they're heading toward, the paths they'll take to get there, and the everyday roots that keep them steady. Light, unhurried check-ins help them notice what's thriving and what's quietly wilting — and turn that into a conversation, never a score.

**Who it's for.** Two people who want to be intentional about their life together, while staying two whole individuals.

**The feeling.** Warm, personal and unhurried — like tending a garden you share. Structured enough to be meaningful; organic enough to change as life does.

> *How to read this document.* §0 holds the principles — when in doubt, defer to them. §1–§2 describe the experience and the ideas behind it. §3–§7 are the build (architecture, data, screens). §8–§10 cover look, quality and scope. Appendices A–F are the concrete source of truth: seed data, wireframes, use cases, copy, design rationale, and open questions.

---

## 0. Guiding Principles (authoritative — defer to these)

*These describe how Manifesto should feel and behave for the couple. Engineering principles live in **Appendix E**.*

- **Equality above all.** There is no owner, admin or hierarchy — two equal members of one shared manifesto. Nothing in the words, the pictures or the behaviour may suggest one person is "in charge", or that one "created" and the other merely "joined".
- **Togetherness is the point.** Manifesto exists to help two people talk, lower barriers, and find better ways of growing together.
- **Transparency by default.** Everything is visible to both. Nothing is hidden from a partner.
- **A gentle prompt, never a judge.** The app surfaces alignment, gaps and differences only to start a conversation — never to score, rank or shame. **No one is ever forced to talk.**
- **Individuality within unity.** Two distinct people sharing one manifesto. Overlap and difference are both healthy signals, not problems to fix.
- **Embrace change.** Like a garden through the seasons, a manifesto grows, adapts and sheds. Editing or **removing** anything is healthy and expected — never an error.
- **Warm and human on the surface, always.** The couple should never feel they're operating a system. Speak *with* them, like a thoughtful companion.

---

## 1. Vision

Two people, one shared, living manifesto.

Manifesto helps a couple name what matters, keep it somewhere they both tend, and gently notice — together — where they're flourishing, where they've drifted apart, and where they may have grown so alike they've lost a little of themselves. From those gentle noticings come better conversations: clearer expectations, kinder accountability, and room to grow both as a pair and as individuals.

Its soul is *"structured roots, organic growth"* — quietly ordered beneath, warm and alive on top.

---

## 2. Core Concepts

### 2.1 The Hierarchy (user-facing)

| User term | Meaning | Time horizon |
|---|---|---|
| **Horizon** | Where you're growing toward | 1–10 years |
| **Path** | How you'll move toward a Horizon | 1–12 months |
| **Root** | An everyday non-negotiable | Day-to-day |

One Horizon holds many Paths; one Path holds many Roots (a healthy balance is roughly 5 → 10 → 10, but nothing is enforced). The time-unit for each layer is fixed (years / months / days); only the number is editable.

> *Backend mapping (strategy / principle / guardrail) lives in §5 and Appendix E — never surfaced to the user.*

### 2.2 Node Shape (the same four prompts at every layer)

| User label | Helper text |
|---|---|
| **Name** | Give it a short, clear name. |
| **What we mean** | Describe it in your own words. |
| **What it means for us** | What this looks like in everyday life. |
| **Why it matters** | The reason behind it. |

### 2.3 Together vs Personal (meaning, not permission)

Each entry is **Together** (shared) or **Personal → {Name}** (about one person). This says *whose life area it concerns* and feeds the alignment conversation. **It never restricts editing — in a shared manifesto, either partner may edit anything.**

> **Clarify to the user, gently:** "Personal" means it's about you — your partner can still see and tend it with you. Nothing here is private from each other; that's the point.

*Signal to surface (softly): too little Together may mean drifting apart; everything identical may mean a lost sense of self.*

### 2.4 One manifesto, every device (shared workspace)

Manifesto is **one shared manifesto, reachable from any of the couple's devices.** Member one may be on their own phone, member two on theirs, they may sit together over a single tablet, or either may use the web. The content is always the same shared manifesto; there is no "my copy".

**Active author.** Because a single device might be used by either person (or both, together), each session has an **active author** — "You're here as **{A} / {B} / Together**" — which simply attributes who made a change. It is:
- chosen when two members exist (skipped while solo; copy says **"You"**),
- changeable at any time from a quiet header control,
- **independent of login** (so a shared tablet can be set to either person, or Together).

> *Renamed from "Editing as" → "You're here as" to avoid implying an edit mode when simply viewing.*

### 2.5 Trace (the Activity story)

Every add, update or **remove** writes a warm, human record — "You added…", "{Name} updated…", "You both removed…". Records carry a snapshot of the name and type so the story survives even after something is removed. Visible inline on each entry and in a manifesto-wide **Activity** story.

### 2.6 Check-ins

| User term | Tends to | Input |
|---|---|---|
| **Reflections** | Roots | Growth scale only — one tap per Root |
| **Retrospectives** | Paths | Growth scale + 2 preset questions |
| **Seasonals** | Horizons | Growth scale + 5–10 preset questions |

No free text anywhere — choosing is quick and unintimidating. Seasonals default to **Together** (either may do one alone). Each check-in ends with gentle, optional conversation prompts.

### 2.7 Growth Scale (five points, from nature) — *always shown with a label*

| Icon | State | Score | Solo | Together |
|---|---|---|---|---|
| 🌳 | Thriving | +2 | "I'm thriving at this" | "We're thriving at this" |
| 🌿 | Growing | +1 | "I'm growing here" | "We're growing here" |
| 🌱 | Sprouting | 0 | "I've made a start" | "We've made a start" |
| 🍂 | Wilting | −1 | "I've drifted" | "We've drifted" |
| 🥀 | Perishing | −2 | "This has slipped away" | "This has slipped away" |

> **Accessibility rule:** the icon is **always paired with its text label**, including inside the one-tap flow.

### 2.8 Scoring, Trends & Baseline

- Weighted by layer (config): Root ×1, Path ×3, Horizon ×5.
- Tracked per member, for Together entries, and for the relationship overall.
- Baseline = Sprouting (0): above the line = flourishing, on = steady, below = needs tending.
- A rolling comparison against the previous equivalent window shows the **trend shape**.

> **Trend display (v1.1):** show the **shape of the trend only** — a calm rising/steady/softening line. **No up/down arrows, no per-person scoreboard.** Never present as a competition between partners.

### 2.9 Rhythm (one cadence setting, per manifesto)

| Preset | Reflections | Retrospectives | Seasonals |
|---|---|---|---|
| **Gentle** | weekly | monthly | 3-monthly |
| **Steady** *(default)* | daily | weekly | monthly |
| **Active** | daily | 2-weekly | monthly |

Daily is the ceiling. Rhythm is **a single setting for the whole manifesto** (not per member). "Due" is computed from the last check-in + cadence — no pre-generated schedule.

> **Changing Rhythm affects future check-ins only.** It never retroactively marks past periods due or not-due; it simply brings the next check-in closer or pushes it further out.

### 2.10 Conversation Prompts (gentle, dismissible, never a verdict)

Derived on completion and always optional:
- **Mismatch** — the two logged different growth for the same entry this period.
- **Wilting/Perishing** — anything scored ≤ −1.
- **Question-triggered** — specific answers (e.g. `each_other`, `no_longer`, `one_carrying_more`, `be_retired`).
- **Divergent trend** — one member softening while the other rises.

Each links to the relevant entry. **Always a suggestion to talk — never required, never scored.**

### 2.11 Gentle notices & reminders

- **In-app only for MVP.** The Activity story and a small, non-blocking **"you're overdue for a check-in"** notice shown **only when the app is opened**. Never nags, never interrupts.
- **Push notifications are backlog** (check-in reminders; partner activity). The event contract (§4.4) is designed so these can be added later with no change to callers.

### 2.12 Check-in lifecycle & edge cases *(new in v1.1)*

- **Nothing set up ⇒ nothing to check in.** A level's check-in only becomes available once that layer exists (no Roots ⇒ no Reflection; no Paths ⇒ no Retrospective; no Horizons ⇒ no Seasonal). The hub shows a warm empty state instead.
- **Proactive check-ins** are allowed at any level, any time — a couple never has to wait for "due".
- **Rhythm changes are forward-only** (see §2.9).
- **Per-manifesto cadence**, not per-member (§2.9).
- **One or both?** Reflections and Retrospectives may be logged by either member or Together; the active author attributes each. A period is **not "forced" complete** — if only one partner checks in, that's fine; mismatch/divergence prompts simply don't fire without two entries.
- **Overdue** is surfaced only as the gentle app-open notice (§2.11), never as pressure.

---

## 3. Technology Stack (Vercel-first, deliberately lean)

| Concern | Choice | Why |
|---|---|---|
| App (all platforms) | **Expo (React Native) + React Native Web** | iOS, Android, Web from one codebase |
| Web host & API | **Next.js (App Router) on Vercel** | Hosts web build and API together |
| Styling | **NativeWind** | Fast, low-config; ideal for a calm light UI |
| API | **tRPC** | End-to-end types, no boilerplate |
| Data/caching | **TanStack Query** (via tRPC) | Caching + optimistic updates |
| Auth | **Clerk** (email OTP) | Least-code OTP; Vercel-friendly |
| Database | **Neon** (Serverless Postgres) | Vercel-native relational store |
| ORM | **Drizzle** | Lean, type-safe, schema-as-code |
| **Realtime presence/sync** *(new)* | **See §4.9** | Lightweight presence + change signalling across devices |

**Delivery option:** cross-platform but may ship **web-first, native-ready** — Next.js web first; iOS/Android are additive (same API, same components), not a rewrite.

---

## 4. Architecture

### 4.1 Shape
One Expo codebase (iOS/Android/Web) talks via tRPC + TanStack Query to a Next.js app on Vercel. Next.js exposes the tRPC handler, runs a thin service layer, and persists through Drizzle → Neon. Clerk guards the tRPC context.

### 4.2 Layers
- **tRPC routers** — thin: validate (Zod), authorise, delegate.
- **Service layer** — all domain logic and invariants; the **only** code that mutates data.
- **Persistence** — Drizzle + Neon; schema-as-code; migrations in repo.

### 4.3 Auth & scoping
Clerk resolves the current user and their manifesto membership. Every procedure is manifesto-scoped. The **active author** is a validated request parameter, decoupled from login identity (enables shared-device and either-person-on-a-device use).

### 4.4 Events (stable contract now, synchronous for MVP)
Within one transaction the service layer mutates data, appends the activity record, then calls `emitEvent(event)`. For MVP `emitEvent` fans out to the realtime channel (§4.9) and does nothing else; call sites and payloads are the permanent contract so async handlers (push, digests) can be added later with no caller changes.

**Contract (additive changes only):**
- `node.created` / `node.updated` / `node.removed` — `{ manifestoId, nodeId, nodeType, nodeName, author, at, changes? }`
- `node.editing.started` / `node.editing.stopped` *(new, presence)* — `{ manifestoId, nodeId, author, at }`
- `member.joined` — `{ manifestoId, memberRef, displayName, at }`
- `checkin.recorded` — `{ manifestoId, level, nodeId, author, growth, weightedScore, at }`
- `settings.updated` — `{ manifestoId, rhythm, at }`

> *Renamed `node.deleted` → `node.removed` to match the user-facing "Remove".*

### 4.5 Invariants (enforced in the service layer)
- **Parent rules:** Horizon has no parent; a Path's parent is a Horizon; a Root's parent is a Path.
- Time unit is fixed by type; only the value is editable.
- `ownership = individual ⇒ owner_id` is a member (semantic only; **never** gates edits).
- `author` is a valid member of the manifesto, or `together`.
- **Removal is a soft delete** (`removed_at` set); children of a removed parent are **soft-removed together** and traced as a single warm event (see §4.10).
- **Cadence/"due"** is computed per manifesto from last check-in + Rhythm; Rhythm changes are forward-only.
- A check-in may only be recorded for a level that has at least one node of that layer.

### 4.6 Project structure (single project, clear folders)
```
/app      Next.js routes (web) + tRPC route handler
/mobile   Expo entry (iOS/Android/Web)
/server   tRPC routers + service layer + event contract + presence
/db       Drizzle schema, migrations, seed (Appendix A)
/ui       Shared components, theme, icons (NativeWind)
/config   env, constants, label/locale, multipliers, cadence, questions
```

### 4.7 Label / locale layer
A single map translates backend enums to user-facing strings (default `en`). The frontend never hardcodes domain copy. See Appendix D.

### 4.8 Caching & optimistic updates
All access via tRPC + TanStack Query (no raw fetch in components). Optimistic updates for node and check-in mutations with rollback and a gentle toast on failure; invalidate queries to keep Tree, Node Detail, Activity and trend cards consistent.

### 4.9 Multi-device sync & presence *(new in v1.1)*
The couple share one manifesto across devices, so changes and "who's here" must feel live without being heavy.

- **Change propagation:** on any mutation, the service emits the event (§4.4) to a lightweight realtime channel. Recommended for MVP: a **managed pub/sub** (e.g. Pusher Channels or Ably) or **Supabase Realtime** — chosen for minimal server code and Vercel/serverless friendliness. Clients subscribe per-manifesto and **invalidate the relevant TanStack Query keys** on receipt (they refetch authoritative data; the event is a *signal*, not the source of truth).
- **Belt-and-braces:** also **refetch on app focus** and support **pull-to-refresh**, so correctness never depends solely on the socket.
- **Presence / editing awareness:** when a member opens the editor for an entry, emit `node.editing.started`; other devices show a quiet inline notice — *"{Name} is tending this Path right now."* Clear on save/cancel/timeout via `node.editing.stopped`. Presence is **advisory only** — it never locks.
- **Conflict handling (MVP):** **last-write-wins at the field level** where feasible, otherwise last-write-wins on the node, with the Activity story preserving both edits as separate traced events. Because presence warns people in advance, true collisions should be rare. *(Field-level merge / live co-editing is backlog.)*

> **Rationale:** the event-driven contract (§4.4) means presence and sync reuse the same payloads the push-notification backlog will use — one contract, many consumers.

### 4.10 Removal (soft delete) *(new in v1.1)*
"Remove" is the only destructive action and is always a **soft delete** (`removed_at` timestamp; rows retained). Removing a parent soft-removes its children in the same transaction. Removed entries disappear from the Tree, check-ins and scoring, but their Activity trace remains. **Viewing/restoring removed entries is backlog** (the data is retained now so the feature can be added without migration).

---

## 5. Data Models

- **users** — `id` (uuid PK = Clerk id) · `email` · `display_name` · `created_at`
- **manifestos** — `id` (uuid PK) · `name?` · `created_at`
- **manifesto_members** *(equality — no role field)* — `id` · `manifesto_id` FK · `user_id` FK · `member_ref` enum(`member_one`|`member_two`) *(neutral anchor, not a rank)* · `joined_at`. Unique: `(manifesto_id, user_id)`, `(manifesto_id, member_ref)`.
- **manifesto_settings** (1:1) — `manifesto_id` FK · `rhythm` enum(`gentle`|`steady`|`active`) · `updated_at`.
- **nodes** *(single polymorphic table)* — `id` · `type` enum(`strategy`|`principle`|`guardrail`) · `parent_id` FK? · `name` · `statement` · `implication` · `rationale` · `ownership` enum(`shared`|`individual`) · `owner_id` FK? *(semantic only)* · `manifesto_id` FK · `horizon_value` int · `horizon_unit` enum(`year`|`month`|`day`) *(fixed by type)* · `created_at` · `updated_at` · **`removed_at` timestamptz? *(new — soft delete)***.
- **activity (trace)** — `id` · `manifesto_id` FK · `node_id` FK? · `node_type` *(snapshot)* · `node_name` *(snapshot)* · `action` enum(`created`|`updated`|`removed`) · `author` enum(`member_one`|`member_two`|`together`) · `created_at`.
- **checkins** — `id` · `manifesto_id` FK · `level` enum(`reflection`|`retrospective`|`seasonal`) · `node_id` FK · `author` enum(`member_one`|`member_two`|`together`) · `growth` smallint(−2..+2) · `weighted_score` smallint · `answers` jsonb? *(selected option keys — never free text)* · `period_start` date · `created_at`.

**Config (not tables):** question sets, layer multipliers, rhythm→cadence mapping, label/locale. **Trends** computed on read from `checkins` (no trend table for MVP).

---

## 6. Screens & Navigation

Tab bar: **Home · Manifesto · Check-ins · Activity · Settings**.

- **Welcome / Auth** — warm framing → email → OTP (with error/resend states).
- **Onboarding** — display name → Start or Join → Rhythm → invite (code/QR) or enter/scan.
- **Active-author control** — "You're here as… {A}/{B}/Together" (two members only; quiet header quick-switch).
- **Home** — manifesto at a glance; trend card (shape only; above/on/below the line); recent activity; a check-in nudge; an invite nudge if solo.
- **Manifesto (Tree)** — Horizons → Paths → Roots as an organic, growing structure; filter All / Together / Personal; add-in-context; expand/collapse. The working surface.
- **Node Detail** — the four prompts, children, edit/remove, inline History, **presence notice** when a partner is tending it.
- **Node Editor** — Together/Personal, four prompts, time value; **quick-add (name first)**; embrace-change Remove copy.
- **Check-ins** — hub + Reflection / Retrospective / Seasonal flows, each ending in a conversation-prompt summary.
- **Activity** — the full manifesto story (load-more; optional filter by person/type).
- **Settings** — display name, manifesto name, Rhythm, invite management, About · Privacy (text), sign out. *(Data export & account deletion: backlog.)*

Web mirrors the same information architecture responsively via React Native Web.

---

## 7. Authentication & Onboarding

- **Auth:** email OTP via Clerk. Up to two members per manifesto (model allows more later). No hierarchy.
- **Onboarding:** sign in → set display name → **Start** or **Join**. Start: optionally name the manifesto, choose a Rhythm, then invite. Join: enter code or scan QR, then confirm. **Solo start allowed**, with gentle, non-blocking invite nudges.
- **Solo → paired:** when a partner joins, the solo member becomes `member_one`; all prior nodes and activity remain correctly attributed to them, and the active-author control (incl. **Together**) appears. No data migration beyond adding the new member.
- **Invites:** short code + QR (same token); single-use; expires after 5 days; regenerable. Web leads with the code (shows QR to scan); native supports camera scan and code entry.

---

## 8. Design System

**Philosophy — "structured roots, organic growth."** Quiet order underneath; calm, warm, journalling on top. The metaphor is nature — roots, growth, seasons — alive, non-linear, free to change. An ecosystem has no hierarchy, reinforcing equality.

- **Aesthetic:** calm, editorial, generous whitespace, unhurried, reduced-motion-aware.
- **Colour:** one muted natural palette for everyone (sage/moss/olive, warm earth, soft greys, off-white "paper", one subtle accent). **Never** assign a colour to a person or imply hierarchy. WCAG AA.
- **Typography:** warm serif for headings; clean sans for body.
- **Theme:** light only (MVP).
- **Signature detail:** the living root system — the Tree as an organic structure with natural connectors (not an org chart). Lightweight for MVP; richer version later.
- **Copy:** warm, personal, relational; embrace-change framing for edit/remove; nature words used lightly, never gimmicky. All strings in locale files.

---

## 9. Non-Functional Requirements

- **UI states — every screen handles:** loading (calm skeletons), empty (warm copy + first action, e.g. *"Plant your first Horizon 🌱"*), error (human copy + retry; no technical detail), offline (read from cache; gentle banner; disable non-optimistic writes).
- **Validation:** shared Zod schemas; client for UX, server authoritative; invariants server-side (§4.5); inline friendly validation; no blocking modals for minor issues.
- **Accessibility:** WCAG AA contrast; full keyboard nav on web; ≥44px touch targets; screen-reader labels on all controls (**icons always paired with text, including the growth scale**); respect reduced-motion; dynamic type.
- **Performance:** fast cold start; lazy-load heavy screens; a typical Reflection completes in ~30s; trend queries indexed and light.
- **Security & privacy:** all data manifesto-scoped and membership-authorised; Clerk owns auth/sessions; **content is intimate** — no analytics on content, no third-party sharing, no content in logs, HTTPS only, least-privilege DB; invite tokens unguessable, single-use, 5-day, revocable.
- **Realtime (§4.9):** presence and change signals are advisory; correctness always backed by refetch-on-focus and pull-to-refresh.
- **Config & env:** env via Vercel; commit `.env.example`, never secrets; `/config` holds all tunables.
- **i18n:** all user-facing strings in locale files (default `en`); backend terms never surfaced.
- **Quality:** TypeScript strict; ESLint + Prettier; conventional commits; service layer is sole mutator; components presentational with no inline domain copy; unit-test invariants (parent rules, scoring, cadence/"due", soft-remove cascade); seed data powers manual/demo testing.

---

## 10. MVP Scope — In / Out

**In:** Email OTP (≤2 members) · onboarding (solo start, invite nudges) · pairing (code + QR, single-use, 5-day) · Horizons→Paths→Roots with four prompts and Together/Personal · shared multi-device workspace + active author · **multi-device sync + presence (§4.9)** · inline + manifesto-wide Activity · Reflections/Retrospectives/Seasonals (radio-only) · weighted scoring + trends (shape only) · conversation prompts · **soft-remove** · gentle app-open overdue notice · Settings (names, Rhythm, invites, About/Privacy text, sign out) · light theme, nature metaphor, organic Tree · i18n-ready copy.

**Out (backlog — reserve, don't build):** push notifications (check-in reminders + partner activity) · **viewing/restoring removed entries** · **data export & account deletion UI** · RAID layer · dark theme · leaving/removing members · >2 members · multiple manifestos · offline write queue · field-level merge / live co-editing · rich overlap visualisations · configurable trend windows/scales · shared-node approval · free-text journalling · richer check-in analytics · dedicated event bus (e.g. Inngest) · full i18n.

---

## Appendix A — Seed Data & Examples
*(unchanged from v1.0 — the paired couple seed: Strong Marriage, Raise Grounded Children, Build Financial Security Together; member_one: Be Healthy, Grow Professionally; member_two: Cultivate Inner Calm. Serves as canonical node shape, ownership examples, and demo data.)*

---

## Appendix B — Low-Fidelity Wireframes (expanded, v1.1)

**Notation:** `[icon]` vector icon · `(btn)` button · `{ }` dynamic value · `«serif»` serif heading · *italics* helper copy. Light theme only.
**Tab bar:** `[home] [tree] [checkins] [activity] [cog]`

### B0. Universal states (apply to every screen)
```
LOADING                     EMPTY                        ERROR                       OFFLINE
┌──────────────────┐        ┌──────────────────┐         ┌──────────────────┐        ┌──────────────────┐
│ ░░░░░░  skeleton  │        │     [sprout]      │         │     [leaf]        │        │ (banner) You're  │
│ ░░░░░░░░░░         │        │  «Nothing here    │         │  «That didn't     │        │ offline — showing│
│ ░░░░░             │        │   yet»            │         │   take»           │        │ the last we saw. │
│ (calm, no spinner │        │ Plant your first  │         │ Nothing was lost. │        │ …screen content… │
│  jitter)          │        │ Horizon 🌱        │         │  ( Try again )    │        │ (writes paused)  │
│                   │        │   ( + Add )       │         │                   │        │                  │
└──────────────────┘        └──────────────────┘         └──────────────────┘        └──────────────────┘
```

### B1. Welcome / Auth (+ error states)
```
WELCOME                         OTP                              OTP — ERROR
┌──────────────────┐            ┌──────────────────┐             ┌──────────────────┐
│     [root icon]   │            │ «Check your email»│             │ «Check your email»│
│    «Manifesto»    │            │  [_][_][_][_][_][_]            │  [_][_][_][_][_][_]
│ A shared space to │            │    ( Verify )     │             │  That code didn't │
│ grow — together.  │            │   Resend code     │             │  match. Try again │
│ Private to the    │            │ Didn't arrive?    │             │  or ( Resend ).   │
│ two of you.       │            │ Check spam.       │             │  (resend throttled│
│ [ your@email.com ]│            └──────────────────┘             │   30s countdown)  │
│   ( Continue )    │   invalid email → inline:                   └──────────────────┘
│ We'll email a code│   "That doesn't look like an email."
└──────────────────┘
```

### B2. Onboarding (start / join)
```
NAME                    START OR JOIN               START → RHYTHM + INVITE        JOIN
┌──────────────┐        ┌──────────────┐            ┌──────────────┐               ┌──────────────┐
│ «Hello»      │        │ «Begin»      │            │ Name it?     │               │ «Join»       │
│ What should  │        │ ◉ Start a new│            │ [Our Manifesto]              │ Enter code   │
│ we call you? │        │   manifesto  │            │ Choose a Rhythm:            │ [______]     │
│ [ {Name} ]   │        │ ○ Join my    │            │ ◉Gentle ○Steady ○Active     │   or         │
│ ( Continue ) │        │   partner's  │            │ ( Create )   │               │ ( Scan QR )  │
└──────────────┘        │ ( Continue ) │            │ then: invite card (B10)     │ ( Join )     │
                        └──────────────┘            └──────────────┘               └──────────────┘
```

### B3. Home (populated · solo · no-data)
```
POPULATED                                SOLO (pre-pairing)              FIRST-RUN (no nodes)
┌────────────────────────────────┐      ┌──────────────────┐            ┌──────────────────┐
│ {Our Manifesto}       [avatar]  │      │ {Our Manifesto}  │            │ «Welcome»        │
│ You're here as: Together ▾      │      │ «Welcome»  (You)  │            │ Let's plant the  │
│ «Welcome back»                  │      │ Grow better      │            │ first thing that │
│ Tend to what matters today.     │      │ together.        │            │ matters.         │
│ ┌ Your manifesto ────────────┐  │      │ ┌ Your manifesto┐│            │ ( + First Horizon│
│ │ 3 Horizons·6 Paths·9 Roots  │  │      │ │ 1 Horizon …   ││            │   🌱 )           │
│ │                 ( Open )    │  │      │ └──────────────┘│            │ (no trend / no   │
│ └────────────────────────────┘  │      │ ┌ Invite ───────┐│            │  check-in cards  │
│ ┌ How we're growing ─────────┐  │      │ │ Invite your    ││            │  until set up)   │
│ │   ╱‾‾\___/‾‾‾   (trend SHAPE │  │      │ │ partner →     ││            └──────────────────┘
│ │   only — above/on/below the │  │      │ └──────────────┘│
│ │   line; no arrows, no score)│  │      │ (no active-author│
│ │   You · Partner · Us        │  │      │  control; copy   │
│ └────────────────────────────┘  │      │  says "You")     │
│ ┌ Check-ins ─────────────────┐  │      └──────────────────┘
│ │ [sprout] A Reflection is    │  │
│ │ ready           ( Begin )   │  │   NOTE: if overdue → a small, calm line only:
│ └────────────────────────────┘  │   "A gentle nudge: you're a little overdue — no rush."
│ ┌ Recently ──────────────────┐  │   (shown on app-open only; dismissible)
│ │ You added a Root "Run 3×…"  │  │
│ │ {B} updated "Strong Marr…"  │  │
│ └────────────────────────────┘  │
├────────────────────────────────┤
│ [home][tree][checkins][act][cog]│
└────────────────────────────────┘
```

### B4. Manifesto / Tree (empty · populated · large)
```
EMPTY                          POPULATED                              LARGE (scroll + collapse)
┌──────────────┐               ┌────────────────────────────────┐    ┌────────────────────────────────┐
│ «Our         │               │ «Our Manifesto»        (+ add) │    │ «Our Manifesto»        (+ add) │
│  Manifesto»  │               │ Filter: All·Together·Personal  │    │ Filter: All·Together·Personal  │
│ Nothing      │               │ ┌ [horizon] Strong Marriage ▾  │    │ ▸ [horizon] Strong Marriage  (6)│  ← collapsed
│ planted yet. │               │ │  Together · next 10 yrs      │    │ ▾ [horizon] Be Healthy          │
│ ( + Plant a  │               │ │  ╰ [path] Communicate… ▾     │    │ │  Personal·{A}·next 5 yrs      │
│   Horizon 🌱)│               │ │  │  ╰ [root] Never go…       │    │ │  ╰ [path] Exercise…           │
└──────────────┘               │ │  ╰ [path] Protect Time ▾     │    │ │     ╰ [root] Run 3×/week      │
                               │ │     ╰ [root] Device-free     │    │ ▸ [horizon] Build Security  (4)│
  ADD-IN-CONTEXT (sheet):      │ ┌ [horizon] Be Healthy ▾       │    │ … (lazy-loaded as you scroll)  │
  "Add to {parent}?"          │ │  Personal · {A} · next 5 yrs │    │ (tap ▸/▾ to collapse a branch; │
   ◉ Path under this Horizon   │ │  ╰ [path] Exercise…          │    │  counts shown when collapsed)  │
   (context sets type/parent)  │ (organic connectors, not an    │    └────────────────────────────────┘
                               │  org chart)                    │
                               └────────────────────────────────┘
```

### B5. Node Detail (+ presence)
```
┌────────────────────────────────┐
│ ‹ back              (edit) (⋯)  │   (⋯) → Remove (soft) · Share-free
│ [horizon]  Together             │
│ «Strong Marriage»               │
│ over the next 10 years          │
│ ── {B} is tending this now ──   │  ← presence notice (advisory, auto-clears)
│ What we mean                    │
│  To have a strong and…          │
│ What it means for us            │
│  Ensuring time to talk…         │
│ Why it matters                  │
│  If we can't talk we build…     │
│ ┌ Paths within this ──────────┐ │
│ │ [path] Communicate Openly → │ │
│ │ [path] Protect Time →       │ │
│ │ ( + add a Path )            │ │
│ └─────────────────────────────┘ │
│ ┌ History ────────────────────┐ │
│ │ You both added this · Mar 2  │ │
│ │ {A} updated "Why it…" · Mar 5│ │
│ └─────────────────────────────┘ │
└────────────────────────────────┘
```

### B6. Node Editor (quick-add → elaborate; validation; remove)
```
QUICK ADD (default)             ELABORATE (expand)                 REMOVE CONFIRM (soft)
┌──────────────┐                ┌────────────────────────────────┐ ┌──────────────────┐
│ ‹ cancel     │                │ ‹ cancel        «New Path»     │ │ «Remove this     │
│ «New Path»   │                │ This belongs to:               │ │  Path?»          │
│ This belongs │                │  ◉ Together  ○ Personal        │ │ Life changes —   │
│ to: ◉Together│                │  (if Personal) whose? {A}/{B}  │ │ remove it if it  │
│    ○Personal │                │ Name           [___________]   │ │ no longer fits.  │
│ Name         │                │ e.g. "Communicate Openly"      │ │ Its 2 Roots will │
│ [__________] │                │ What we mean   [___________]   │ │ be removed too.  │
│ ( Save )     │                │ e.g. "We share honestly…"      │ │ (Nothing is lost │
│ + Add detail▾│                │ What it means for us [_______] │ │  — you can revisit│
└──────────────┘                │ Why it matters [___________]   │ │  removals later.)│
  (name required; inline        │ Time horizon   [ 6 ] months    │ │ ( Remove )(Keep) │
   "Give it a short name"       │ ( Save )                       │ └──────────────────┘
   if blank)                    └────────────────────────────────┘
```

### B7. Check-ins — hub (+ empty)
```
HUB (ready)                              HUB (nothing set up yet)
┌────────────────────────────────┐      ┌────────────────────────────────┐
│ «Check-ins»                    │      │ «Check-ins»                    │
│ Small moments to care for what │      │ Once you've planted a few      │
│ you're growing.                │      │ Roots, Paths and Horizons,     │
│ ┌ Today ─────────────────────┐ │      │ gentle check-ins appear here.  │
│ │ [sprout] Reflection ready  │ │      │ ( Go to your manifesto → )     │
│ │          ( Begin )         │ │      └────────────────────────────────┘
│ └────────────────────────────┘ │
│ ┌ This week ─────────────────┐ │      NOTE: a level with no nodes is
│ │ [leaf] Retrospective Sunday │ │      hidden (no Roots ⇒ no Reflection).
│ └────────────────────────────┘ │      "Check in early" link always available
│ ┌ This season ───────────────┐ │      for any set-up level (proactive).
│ │ [tree] Seasonal in 2 weeks  │ │
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

### B8. Reflection flow (labelled scale · undo · progress)
```
┌────────────────────────────────┐
│ ‹ close    «Reflection» 3/9     │
│ You're here as: Together        │
│ [root] Never go to bed on an    │
│ argument                        │
│ How's this feeling?             │
│  🌳       🌿      🌱     🍂    🥀 │
│ Thriving Growing Sprout Wilt Perish   ← LABELS always shown
│  (one tap → auto-advance)       │
│  ‹ back one   (undo last tap)   │   ← correct a mis-tap
│  ● ● ● ○ ○ ○ ○ ○ ○  (progress)  │
└────────────────────────────────┘
        │ last item →
        ▼
SUMMARY (the emotional payoff)
┌────────────────────────────────┐
│ «A few things worth talking     │
│  about»  (all optional)         │
│ 🍂 "Device-free evening" has     │
│    drifted — revisit together?  │
│    ( Open ) ( Not now )         │
│ 🌳 You're thriving at "Savings"  │
│    — worth celebrating.         │
│ ( Done )                        │
└────────────────────────────────┘
```

### B9. Retrospective & Seasonal flows (resume-safe)
```
RETROSPECTIVE (Path)                     SEASONAL (Horizon, Together)
┌────────────────────────────────┐      ┌────────────────────────────────┐
│ ‹ close  «Retrospective» 1/6    │      │ ‹ close      «Seasonal» 1/3     │
│ [path] Communicate Openly       │      │ A moment to reflect together.   │
│ Overall?                        │      │ [horizon] Strong Marriage       │
│  🌳 🌿 🌱 🍂 🥀 (+ labels)       │      │ Still true?                     │
│ How consistent this week?       │      │  🌳 🌿 🌱 🍂 🥀 (+ labels)       │
│  ○ very ○ some slips ○ rarely   │      │ (radio questions S1–S10, one    │
│ What got in the way?            │      │  per view, gentle progress)     │
│  ○ nothing ○ time ○ energy …    │      │ ( Revisit this Horizon → )      │
│ ‹ back     ( Next → )           │      │ ‹ back        ( Next → )        │
└────────────────────────────────┘      └────────────────────────────────┘
  Leaving mid-flow → "Save & finish later?" (resume from where you left off)
```

### B10. Invite card
```
┌──────────────────┐
│ «Invite your      │
│  partner»         │
│   [ QR CODE ]     │
│  Code: 7K-F2PM    │
│ Single-use · 5 days│
│ ( Copy ) ( Share )│
│ ( New code )      │
└──────────────────┘
```

### B11. Activity (+ empty · load-more · filter)
```
POPULATED                                EMPTY
┌────────────────────────────────┐      ┌──────────────────┐
│ «Your story»                   │      │ «Your story»     │
│ Every change, together.        │      │ Nothing's grown  │
│ Filter: All · {A} · {B} · Us   │      │ here yet — it     │
│ Today                          │      │ starts when you   │
│  [+] You added a Root "Run 3×" │      │ plant something.  │
│  [~] {B} updated a Horizon…    │      └──────────────────┘
│ Earlier this week              │
│  [–] You both removed a Root…  │   (differentiated from Home's
│  [+] {B} joined the manifesto  │    "How we're growing" trend card)
│  ( Show more )                 │
├────────────────────────────────┤
│ [home][tree][checkins][act][cog]│
└────────────────────────────────┘
```

### B12. Settings
```
┌────────────────────────────────┐
│ «Settings»                     │
│ You                            │
│  Display name {Name}       ›   │
│  Email        {email}          │
│ Manifesto                      │
│  Name {Our Manifesto}      ›   │
│  Members {A}, {B}              │
│  Invite partner / code     ›   │
│ Rhythm                         │
│  ◉ Gentle  ○ Steady  ○ Active  │
│  (changes affect future check- │
│   ins only)                    │
│ About · Privacy            ›   │  ← text pages (content: backlog)
│        ( Sign out )            │
├────────────────────────────────┤
│ [home][tree][checkins][act][cog]│
└────────────────────────────────┘
```

---

## Appendix C — Use Cases (double as acceptance criteria)

*v1.0 UC-01…UC-17 retained. New/updated:*

- **UC-06 · Set the active author** — Header "You're here as ▾" → {A}/{B}/Together. *Accept:* attribution follows selection; no login change; copy adapts; label never reads "Editing as".
- **UC-14 · Evolve with the seasons (Remove)** — Remove any entry with embrace-change copy; parent remove soft-removes children. *Accept:* soft delete (`removed_at`); children cascade in one transaction; Activity trace remains; no warning/error tone; removed items leave Tree/scoring.
- **UC-18 · Two devices, one manifesto** *(new)* — Member A edits on phone A while member B views on phone B. *Accept:* B sees a presence notice while A edits; on A's save, B's view updates (socket signal → query invalidation, backed by focus refetch); last-write-wins; both edits traced.
- **UC-19 · Gentle overdue notice** *(new)* — A check-in is overdue. *Accept:* a calm, dismissible line appears **only on app open**; never blocks; never implies fault; disappears once checked in.
- **UC-20 · Nothing set up** *(new)* — No Roots exist. *Accept:* Reflection is unavailable; hub shows warm empty state pointing to the manifesto; no "due" computed for that level.
- **UC-21 · Change Rhythm** *(updated)* — Settings → Gentle/Steady/Active. *Accept:* single per-manifesto setting; remaps **future** cadences only; never retro-marks past periods.
- **UC-22 · Correct a mis-tap** *(new)* — During a Reflection, undo the last growth tap. *Accept:* "back one / undo last" restores the previous item; no data saved for the reverted item until re-tapped.

---

## Appendix D — Locale File Structure (i18n-ready; default en)

*All user-facing copy lives here; no hardcoded strings in components. v1.0 keys retained, with v1.1 additions marked.*

```
terms:        { horizon, path, root, checkins, reflection, retrospective, seasonal }
termsDesc:    { horizon, path, root }
fields:       { name, statement, implication, rationale }         # + helper + example placeholder (new)
ownership:    { shared: "Together", individual: "Personal" }
author:       { memberOne, memberTwo, together, you }              # "you" (solo) (new)
activeAuthor: { label: "You're here as" }                          # renamed from "Editing as" (new)
growth:       { thriving|growing|sprouting|wilting|perishing : { solo, together, label } }  # label (new)
actions:      { created, updated, removed }                        # removed replaces deleted (new)
trace:        { "{who} added {name}", "{who} updated {name}",
                "You both removed {name}", "{who} joined the manifesto" }
prompts:      { mismatch, wilting, divergence, each_other, no_longer,
                one_carrying_more, tension, be_retired, rethink }
presence:     { tending: "{name} is tending this {term} right now" }   # (new)
overdue:      { gentleNotice: "A gentle nudge: you're a little overdue — no rush." }  # (new)
onboarding:   { welcome, displayNamePrompt, startVsJoin, invite, nudge }
rhythm:       { gentle, steady, active, futureOnlyNote }            # futureOnlyNote (new)
remove:       { confirm, cascadeNote, keep }                        # soft-remove copy (new)
empty:        { tree, checkins, activity, home }                   # home (new)
states:       { loading, error, offline }                          # (new)
common:       { buttons, confirmations }
```

---

## Appendix E — Design Rationale (team analogy & engineering principles)

*Moved here from v1.0 §0 "Performance" and "Build" so the front-of-document stays human. This section informs design but is never surfaced to users.*

**The team analogy (why the model works).** A thriving relationship shares traits with a healthy team: **P1** shared purpose · **P2** clear expectations · **P3** alignment with autonomy · **P4** fast feedback · **P5** honest retrospection · **P6** psychological safety · **P7** blameless adaptation · **P8** pre-empting problems · **P9** recognition · **P10** equal ownership. Horizons/Paths/Roots, check-ins, trends and prompts each serve one or more of these — but to the couple they are only ever a garden, never a dashboard.

**Backend ↔ frontend term mapping.** strategy→Horizon · principle→Path · guardrail→Root. Architectural precision underneath; human language on top, via the single label/locale layer (Appendix D). Backend terms are **never** surfaced.

**Engineering principles.** Less code, more configuration; Vercel-native services; API-driven and event-based by contract (synchronous for MVP); type-safe end to end; ruthless MVP discipline — *model for the future, build for now*.

---

## Appendix F — Open Questions & Next Iterations (for v1.2)

*Not blockers for build; capture so nothing is lost.*

1. **Realtime provider choice** — confirm Pusher/Ably vs Supabase Realtime (cost, Vercel fit, RN support). Write a thin adapter so it's swappable.
2. **Presence timeout** — how long before `node.editing.started` auto-clears (e.g. 60–90s of inactivity)?
3. **Conflict UX** — is silent last-write-wins acceptable, or do we want a quiet "{Name} also changed this — here's the latest" note?
4. **Scoring worked examples** — add a concrete calculation from Appendix A seed data so scoring/trends are unambiguous and unit-testable.
5. **Config example files** — ship full `/config` sample content (question sets with keys, cadence map, multipliers, complete locale `en`) as the single source of truth for Claude Code.
6. **Copy deck** — final strings for every button, empty state, prompt and confirmation (reduces invented, off-tone copy at build time).
7. **Data export & account deletion** — minimal flows; confirm legal/privacy obligations given intimate content.
8. **Trend visual spec** — exact definition of "above/on/below the line" and the window used, now that arrows are removed.
# Manifesto — Build Instructions

## Executive Summary

**Manifesto** is a shared life-planning and accountability app for couples. It gives a relationship the same operating system that makes high-performing teams thrive: a shared purpose, clear expectations, fast feedback, honest retrospection, and the safety to adapt without blame.

**Who it's for.** Two people (a marriage or relationship) who want to work, communicate, and grow as one — while remaining individuals.

**The problem it solves.** Couples rarely have a single, shared, living "manifesto" — an agreed direction, the principles that guide them, and the daily non-negotiables that hold them steady. Manifesto creates one, and keeps it alive through light, regular check-ins that surface alignment and gently prompt conversation.

**The shape of the solution.**
- A **hierarchy** the couple builds together: **Horizons** (long-term direction) → **Paths** (how we'll get there) → **Roots** (everyday non-negotiables).
- A **shared workspace** — built for two people on one device — where everyone edits everything, and every change is attributed and traceable.
- Light **Check-ins** (Reflections, Retrospectives, Seasonals) that track growth on a five-point, nature-based scale and surface trends and conversation prompts.

**The feel.** Architectural precision underneath; calm, warm, therapeutic journalling on top. The guiding metaphor is **nature, not buildings** — roots and seasons: structured, yet alive and free to change.

> **How to read this document.** §0 governs everything — when in doubt, defer to the principles. §2 defines the domain. §4–§7 define the build. §8–§10 define look, quality, and scope. Appendices A–D are the concrete source of truth: seed data, wireframes, use cases (acceptance criteria), and copy.

---

## 0. Guiding Principles  *(authoritative — defer to these)*

### Product
- **Equality above all.** No owner, admin, or hierarchy. Two equal members of one shared manifesto. Nothing in data, logic, or copy may imply one person is "in charge", or that one "created" and the other "joined".
- **Togetherness is the point.** Enable communication; break down barriers; seed better ways of working together.
- **Transparency by default.** Everything is visible to both. Nothing is hidden.
- **A conversation prompt, not a judge.** Surface alignment, gaps, and differences to start conversations — never to score, rank, or shame.
- **Individuality within unity.** Two distinct people seeking a shared manifesto. Overlap and difference are signals, not problems.
- **Embrace change.** Like nature through the seasons, a manifesto grows, adapts, and sheds. Editing or removing anything is healthy and expected.
- **Warm, human language on the surface.** Never systemy. Speak *with* the couple.

### Build
- Less code, more configuration. Prefer Vercel-native services.
- API-driven; event-based by contract (synchronous for MVP).
- Architectural language in the backend; human language on the frontend, via a single label/locale layer (i18n-ready).
- Type-safe end to end. Ruthless MVP discipline. Model for the future, build for now.

### Performance (a relationship runs like a high-performing team)
P1 Shared purpose · P2 Clear expectations · P3 Alignment with autonomy · P4 Fast feedback · P5 Honest retrospection · P6 Psychological safety · P7 Blameless adaptation · P8 Pre-empting problems · P9 Recognition · P10 Equal ownership.

---

## 1. Vision

Two people maintain personal and shared entries within one manifesto. The app surfaces alignment, gaps, and over-uniformity to improve communication, set expectations, hold each other to account, and nurture growth. Its soul is architectural underneath and natural on the surface — *"structured roots, organic growth"* — with a calm, therapeutic, journalling tone.

---

## 2. Core Concepts

### 2.1 The Hierarchy

| Backend term | User term | Architecture layer | Meaning | Time horizon |
|---|---|---|---|---|
| Strategy | **Horizon** | Conceptual — what & why | Where you're growing toward | 1–10 years |
| Principle | **Path** | Logical — how we decide | How you'll move toward it | 1–12 months |
| Guardrail | **Root** | Physical — what we never cross | Everyday non-negotiables | Day-to-day |

One Horizon has many Paths; one Path has many Roots (unenforced; ~5→10→10 is a healthy balance). `horizon_unit` is fixed per layer (year/month/day); only the numeric value is user-editable.

### 2.2 Node Shape (same four fields at every layer)

| Backend field | User label | Helper text |
|---|---|---|
| name | Name | Give it a short, clear name. |
| statement | What we mean | Describe it in your own words. |
| implication | What it means for us | What this looks like in everyday life. |
| rationale | Why it matters | The reason behind it. |

### 2.3 Ownership *(semantic, not access control)*
Each node is **Together** (`shared`) or **Personal → {Name}** (`individual`). This classifies *whose life area* it concerns and drives the alignment conversation. It does **not** restrict editing — in a shared workspace, anyone may edit anything. Signal to surface: too little shared = drifting apart; total uniformity = lost individuality.

### 2.4 Shared Workspace & Active Author
Built for two people on one device. Everyone views and edits everything; one manifesto holds both personal and shared nodes. On use (once two members exist), the user picks who's at the controls — **{A} / {B} / Together** — which sets attribution for the session and is changeable anytime. It is independent of login (one account can act as either member). With a single member, this is skipped and copy simply says "You".

### 2.5 Trace
Every create/update/delete writes an activity record (with name/type snapshots so it survives deletion), shown warmly: *"You added…", "{Name} updated…", "You both removed…"*. Visible both inline on a node and in a manifesto-wide Activity feed.

### 2.6 Check-ins

| User term | Cadence | Reviews | Input |
|---|---|---|---|
| **Reflections** | daily-ish | Roots | Growth scale only — one tap per Root |
| **Retrospectives** | weekly-ish | Paths | Growth scale + 2 preset radio questions |
| **Seasonals** | monthly-ish | Horizons | Growth scale + 5–10 preset radio questions |

No free text anywhere (speed is sacred). Seasonals default to **Together** (individual allowed). Each ends with gentle conversation prompts.

### 2.7 Growth Scale (five-point, nature-based)

| State | Score | Solo copy | Together copy | Icon |
|---|---|---|---|---|
| 🌳 Thriving | +2 | "I'm thriving at this" | "We're thriving at this" | tree |
| 🌿 Growing | +1 | "I'm growing here" | "We're growing here" | leaf |
| 🌱 Sprouting | 0 | "I've made a start" | "We've made a start" | sprout |
| 🍂 Wilting | −1 | "I've drifted" | "We've drifted" | falling leaf |
| 🥀 Perishing | −2 | "This has slipped away" | "This has slipped away" | wilted flower |

### 2.8 Scoring, Trends & Baseline
- Weighted by layer (config): Root ×1, Path ×3, Horizon ×5.
- Trends tracked per member, for Together entries, and for the relationship overall.
- Baseline = Sprouting (0): above the line = flourishing, on = steady, below = needs tending.
- Rolling comparison vs the previous equivalent window → direction (↑ / → / ↓).

### 2.9 Rhythm (single cadence setting)

| Preset | Reflections | Retrospectives | Seasonals |
|---|---|---|---|
| Gentle | weekly | monthly | 3-monthly |
| **Steady** (default) | daily | weekly | monthly |
| Active | daily | 2-weekly | monthly |

Daily is the ceiling. "Due" is computed from last check-in + cadence (no pre-generated schedule).

### 2.10 Conversation Prompts *(derived on completion; gentle, dismissible)*
1. **Mismatch** — members log different growth for the same node this period.
2. **Wilting/Perishing** — any node scored ≤ −1.
3. **Question-triggered** — specific option keys (e.g. each_other, no_longer, one_carrying_more, be_retired).
4. **Divergent trend** — one member trending ↑ while the other trends ↓.

Each links to the relevant node. Always suggestions, never verdicts.

### 2.11 Notifications
In-app activity feed only for MVP (push is backlog). Driven by events.

---

## 3. Technology Stack  *(Vercel-first, deliberately lean)*

| Concern | Choice | Why |
|---|---|---|
| App (all platforms) | **Expo (React Native) + React Native Web** | iOS, Android, Web from one codebase. |
| Web host & API | **Next.js (App Router) on Vercel** | Hosts the web build and the API together. |
| Styling | **NativeWind (Tailwind for RN)** | Fast, beautiful, low-config; ideal for a calm, light-only UI. |
| API | **tRPC** | End-to-end types, no API boilerplate. |
| Data/caching | **TanStack Query** (via tRPC) | Caching + optimistic updates for free. |
| Auth | **Clerk** (email OTP) | Least-code OTP; Vercel-friendly. |
| Database | **Neon** (Serverless Postgres) | Vercel-native relational store. |
| ORM | **Drizzle** | Lean, type-safe, schema-as-code. |

**Deliberately excluded from MVP:** a monorepo toolchain (use a single project with clear internal folders), a dedicated event bus, dark mode, push notifications. See §10.

**Delivery option:** the stack is cross-platform, but may be built **web-first, native-ready** — ship the Next.js web experience first; iOS/Android are additive (same API, same components), not a rewrite.

---

## 4. Architecture

### 4.1 Shape
One Expo codebase (iOS/Android/Web) talks via **tRPC + TanStack Query** to a **Next.js app on Vercel**. Next.js exposes the tRPC handler, runs a thin service layer, and persists through **Drizzle → Neon**. **Clerk** guards the tRPC context.

### 4.2 Layers
1. **tRPC routers** — thin: validate input (Zod), authorise, delegate.
2. **Service layer** — all domain logic and invariants; the *only* code that mutates data.
3. **Persistence** — Drizzle + Neon; schema-as-code; migrations in the repo.

### 4.3 Auth & scoping
Clerk resolves the current user and their manifesto membership. Every procedure is **manifesto-scoped** (a user may only touch their own manifesto). The **active author** is a request parameter, validated against membership and decoupled from the login identity (this enables shared-device use).

### 4.4 Events *(contract now, synchronous for MVP)*
Define a stable event contract; implement it synchronously. Within one transaction the service layer mutates data **and** appends the `activity` record, then calls `emitEvent(event)`. For MVP `emitEvent` does no extra work; the call sites and payloads are the permanent contract, so an async handler (e.g. push notifications) can be added later with no changes to callers.

Contract (payloads are an API — additive changes only):
- `node.created` / `node.updated` / `node.deleted` — { manifestoId, nodeId, nodeType, nodeName, author, at, changes? }
- `member.joined` — { manifestoId, memberRef, displayName, at }
- `checkin.recorded` — { manifestoId, level, nodeId, author, growth, weightedScore, at }
- `settings.updated` — { manifestoId, rhythm, at }

### 4.5 Invariants *(enforced in the service layer)*
- Parent rules: Horizon has no parent; Path's parent is a Horizon; Root's parent is a Path.
- `horizon_unit` is fixed by type; only the value is editable.
- `ownership = individual` ⇒ `owner_id` is a member (semantic only; never gates edits).
- `author` is a valid member of the manifesto, or `together`.

### 4.6 Project structure *(single project, clear folders)*

    /app            Next.js routes (web) + tRPC route handler
    /mobile         Expo entry (iOS/Android/Web)
    /server         tRPC routers + service layer + event contract
    /db             Drizzle schema, migrations, seed (Appendix A)
    /ui             Shared components, theme, icons (NativeWind)
    /config         env, constants, label/locale, multipliers, cadence, questions

### 4.7 Label / locale layer
A single map translates backend enums to user-facing strings. The frontend never hardcodes domain copy; all wording lives here (default `en`), isolating i18n.

### 4.8 Offline / sync (MVP)
TanStack Query caching plus optimistic updates with rollback on failure. Full offline-first is backlog.

---

## 5. Data Models

**users** — id (uuid PK = Clerk id) · email · display_name · created_at

**manifestos** — id (uuid PK) · name (optional) · created_at

**manifesto_members** *(equality — no role field)* — id · manifesto_id FK · user_id FK · member_ref `enum(member_one|member_two)` *(neutral anchor, not a rank)* · joined_at. Unique: (manifesto_id, user_id) and (manifesto_id, member_ref).

**manifesto_settings** *(1:1)* — manifesto_id FK · rhythm `enum(gentle|steady|active)` · updated_at. (Rhythm maps to the three cadences via config.)

**nodes** *(single polymorphic table)* — id · type `enum(strategy|principle|guardrail)` · parent_id FK? (null = strategy) · name · statement · implication · rationale · ownership `enum(shared|individual)` · owner_id FK? *(semantic only)* · manifesto_id FK · horizon_value int · horizon_unit `enum(year|month|day)` *(fixed by type)* · created_at · updated_at.

**activity** *(trace)* — id · manifesto_id FK · node_id FK? · node_type *(snapshot)* · node_name *(snapshot)* · action `enum(created|updated|deleted)` · author `enum(member_one|member_two|together)` · created_at. Snapshots ensure the trace survives deletion.

**checkins** — id · manifesto_id FK · level `enum(reflection|retrospective|seasonal)` · node_id FK · author `enum(member_one|member_two|together)` · growth `smallint(−2..+2)` · weighted_score smallint (growth × layer multiplier) · answers jsonb? *(selected option keys — never free text)* · period_start date · created_at.

**Config (not tables)** — check-in question sets, layer multipliers, rhythm→cadence mapping, label/locale maps (all in `/config`).

**Trends** — computed on read from `checkins` (weighted_score across windows), grouped by author and overall. No trend table for MVP.

---

## 6. Screens & Navigation

**Tab bar:** Home · Manifesto · Check-ins · Activity · Settings.

1. **Welcome / Auth** — vision framing → email → OTP code.
2. **Onboarding** — display name → start or join → Rhythm → invite (code/QR) or enter/scan.
3. **Active-Author Selector** — "Who's here right now?" (two members only; also a header quick-switch).
4. **Home** — manifesto at a glance; growth-trend card (above/on/below the line, per member + overall); recent activity; a Check-ins nudge; an invite nudge if solo.
5. **Manifesto (Tree)** — Horizons → Paths → Roots as an organic, growing structure; filter All / Together / Personal. The working surface.
6. **Node Detail** — the four fields, children, edit/delete, and inline History.
7. **Node Editor** — ownership, fields, horizon value; embrace-change delete copy.
8. **Check-ins** — hub plus Reflection / Retrospective / Seasonal flows, each ending in a conversation-prompt summary.
9. **Activity** — the full manifesto-wide trace.
10. **Settings** — display name, manifesto name, Rhythm, invite management, sign out.

Web mirrors the same information architecture responsively via React Native Web.

---

## 7. Authentication & Onboarding

- **Auth:** email OTP via Clerk. Up to two members per manifesto (model allows more later). No hierarchy.
- **Onboarding:** sign in → set display name → **Start** or **Join**. *Start:* optionally name the manifesto, choose a **Rhythm**, then invite. *Join:* enter code or scan QR, then confirm. Solo start is allowed, with gentle, non-blocking nudges to invite a partner.
- **Invites:** a short code **and** a QR encoding the same token; single-use; expires after **5 days**; regenerable. Web leads with the code (and displays the QR for a phone to scan); native supports camera scan and code entry.
- **Solo member:** the active-author selector is skipped and copy says "You".

---

## 8. Design System

### Philosophy — "structured roots, organic growth"
Architectural precision underneath; calm, warm, therapeutic journalling on top. The metaphor is **nature, not buildings**: roots, growth, seasons — structured yet alive, non-linear, and free to change. An ecosystem has no hierarchy, reinforcing equality.

### Aesthetic
Calm and editorial. Generous whitespace; unhurried pacing; gentle, reduced-motion-aware motion. Nature-inspired **vector iconography** throughout, with a consistent line weight.

### Colour — one muted, natural palette for everyone
Sage, moss and olive greens; warm earth and brown; soft greys; off-white "paper"; one subtle accent for actions/emphasis. **Never** assign colour to a person or imply hierarchy. Meet WCAG AA contrast.

### Typography
A warm serif for headings (carrying *name* and *What we mean*); a clean, legible sans for body. Comfortable line-height and measure.

### Theme
**Light only** for MVP.

### Signature detail — the living root system
The Tree renders Horizon → Path → Root as an organic, growing structure with natural connectors (not an org chart). MVP uses a tasteful, lightweight expression; a richer interactive version can follow.

### Copy
Warm, personal, relational. Embrace-change framing when editing or removing ("Life changes — remove this if it no longer fits"). Nature words used lightly, never gimmicky. All strings live in locale files.

---

## 9. Non-Functional Requirements

- **Data & state:** all access via tRPC + TanStack Query (no raw fetch in components). Optimistic updates for node and check-in mutations, with rollback and a gentle toast on failure; invalidate queries to keep Tree, Node Detail, Activity, and trend cards consistent.
- **UI states:** every screen handles **loading** (calm skeletons), **empty** (warm copy + a first action, e.g. "Plant your first Horizon 🌱"), **error** (human copy + retry; no technical detail), and **offline** (read from cache; gentle banner; disable non-optimistic writes).
- **Validation:** shared Zod schemas; the client validates for UX, the server authoritatively; invariants enforced server-side (§4.5). Inline, friendly validation; no blocking modals for minor issues.
- **Accessibility:** WCAG AA contrast; full keyboard nav on web; ≥44px touch targets; screen-reader labels on all controls (icons always paired with text, including the growth scale); respect reduced-motion; support dynamic type.
- **Performance:** fast cold start; lazy-load heavy screens; a typical Reflection set completes in under ~30 seconds; trend queries are indexed and light.
- **Security & privacy:** all data manifesto-scoped and membership-authorised; Clerk owns auth/sessions; treat content as intimate — no analytics on content, no third-party content sharing, no content in logs, HTTPS only, least-privilege DB access; invite tokens are unguessable, single-use, 5-day, revocable.
- **Configuration & environments:** env via Vercel settings; commit `.env.example`, never secrets. `/config` holds all tunables (multipliers, cadence mapping, question sets, labels/locale).
- **Internationalisation:** all user-facing strings in locale files (default `en`); backend terms never surfaced.
- **Quality & testing:** TypeScript strict; ESLint + Prettier; conventional commits; the service layer is the sole mutator; components stay presentational with no inline domain copy; unit-test service-layer invariants (parent rules, scoring, cadence/"due"); seed data powers manual and demo testing.

---

## 10. MVP Scope — In / Out

### In

| Area | Included |
|---|---|
| Auth | Email OTP (Clerk); up to 2 members (model allows more) |
| Onboarding | Display name, start/join, Rhythm, solo start, invite nudges |
| Pairing | Invite code + QR (single-use, 5-day expiry) |
| Manifesto | Horizons → Paths → Roots; four fields; Together/Personal; horizons |
| Collaboration | Shared workspace; everyone edits; active-author selector |
| Trace | Inline per-node history + manifesto-wide Activity feed |
| Check-ins | Reflections, Retrospectives, Seasonals (radio-only, no free text) |
| Scoring/Trends | Weighted (×1/×3/×5); per-member + overall; rolling; baseline 0 |
| Prompts | Derived conversation starters |
| Notifications | In-app activity feed |
| Settings | Display name, manifesto name, Rhythm, invites, sign out |
| Design | Light theme; calm/editorial; nature metaphor; organic Tree; iconography |
| Platforms | iOS, Android, Web (one codebase); web-first, native-ready |
| i18n | Copy in locale files (en) |

### Out (backlog — reserve, don't build)
RAID layer · push notifications · dark theme · leaving/removing members · >2 members · multiple manifestos per user · offline write queue · rich overlap visualisations · configurable trend windows/scales · shared-node approval workflows · free-text journalling · richer check-in analytics/history · full i18n (more languages) · dedicated event bus (e.g. Inngest).

---

## Appendix A — Seed Data & Examples

> Serves as canonical examples of the node shape and ownership model, and as realistic seed data. Context: a paired couple — **member_one** and **member_two**. Backend terms shown for clarity; the UI uses Horizon/Path/Root.

### Shared

**Horizon — Strong Marriage** *(Together)*
- What we mean: To have a strong and supportive marriage where we enable each other to be the best person we can.
- What it means for us: Ensuring time to talk; being OK with our differences, our strengths and weaknesses; enabling personal and collective growth.
- Why it matters: If we can't talk we build a barrier, and it's the wrong dynamic in front of the kids. We must retain our individuality yet be a shared unit — having each other's backs even at the toughest times.
  - **Path — Protect Time Together** — We ring-fence distraction-free time.
    - **Root — One device-free evening together per week** (7 days)
  - **Path — Communicate Openly** — We share honestly and promptly, even when hard.
    - **Root — Never go to bed on an unresolved argument** (1 day)

**Horizon — Raise Grounded Children** *(Together)*
- What we mean: To raise children who are kind, resilient, curious, and secure in who they are.
- What it means for us: Consistent parenting, shared values, modelling the behaviour we want to see, presence over perfection.
- Why it matters: Our children learn more from what we do than what we say; a united, grounded home lets them thrive.
  - **Path — Parent as a United Front** — Aligned decisions; back each other up.
    - **Root — Never undermine the other parent in front of the children** (1 day)
  - **Path — Be Present** — Full attention at key daily moments.
    - **Root — Devices away during family mealtimes** (1 day)

**Horizon — Build Financial Security Together** *(Together)*
- What we mean: To build a stable foundation that gives our family freedom, choice, and resilience.
- What it means for us: Shared visibility of finances, living within our means, saving consistently, spending aligned to our values.
- Why it matters: Money stress strains relationships; security buys options and reduces conflict.
  - **Path — Decide Money Together** — Significant decisions made jointly.
    - **Root — Discuss any spend over an agreed threshold before committing** (1 day)
  - **Path — Save Consistently** — Pay our future selves first.
    - **Root — Transfer to savings every month without fail** (30 days)

### Personal — member_one

**Horizon — Be Healthy** *(Personal)*
- What we mean: To live a healthy, active lifestyle, day and night, weekday and weekend, all year and on holidays.
- What it means for us: Time for regular exercise, quality food, and mindfulness.
- Why it matters: To live longer, support my children as I age, stave off injury and lethargy, and keep a well-functioning brain.
  - **Path — Exercise Regularly** — Consistent movement, strength, and stamina.
    - **Root — Run at least 3 times per week** (7 days)
  - **Path — Eat Well** — Mostly quality, unprocessed food.
    - **Root — No takeaways on weeknights** (1 day)

**Horizon — Grow Professionally** *(Personal)*
- What we mean: To keep growing in capability and impact, without sacrificing what matters most.
- What it means for us: Deliberate learning, seeking challenge, and boundaries so work serves life.
- Why it matters: Growth keeps work meaningful and secures options; boundaries keep it from consuming everything.
  - **Path — Keep Learning** — Continuous investment in skills.
    - **Root — Spend at least 2 hours learning each week** (7 days)
  - **Path — Protect Boundaries** — Work has a defined place.
    - **Root — No work emails after 6pm on weekdays** (1 day)

### Personal — member_two

**Horizon — Cultivate Inner Calm** *(Personal)*
- What we mean: To live with a calmer, more present mind, less ruled by stress and reactivity.
- What it means for us: Daily practices that build stillness; noticing triggers early.
- Why it matters: A calm mind makes me a better partner and parent, and lets me enjoy the life we're building.
  - **Path — Practice Mindfulness** — Daily space for stillness.
    - **Root — 10 minutes of mindfulness every day** (1 day)
  - **Path — Protect Rest** — Prioritise sleep and genuine downtime.
    - **Root — In bed by 10:30pm on weeknights** (1 day)

### Check-in Question Sets
> Stored in `/config`. Radio/select only. An optional `score` feeds trends; questions without a score are reflective and may trigger a conversation prompt.

**Retrospective — per Path (growth scale + 2 questions)**
- `cadence_feel` "How consistent did this feel this week?" — very_consistent (+1) · some_slips (0) · rarely (−1)
- `blocker` "What got in the way most?" — nothing_flowed · time · energy_motivation · circumstances · each_other → prompt: "Something between you got in the way — worth talking about?"

**Seasonal — per Horizon (growth scale + up to 10 questions)**
- `still_true` "Does this Horizon still feel true for us?" — yes_strongly (+1) · mostly (0) · less_than_before (−1) · no_longer (−2) → less_than_before/no_longer → prompt: "This Horizon may be changing — revisit it together?"
- `direction` "Are we moving toward it?" — steadily (+1) · slowly (0) · stalled (−1) · drifting_away (−2)
- `balance` "Is this shared fairly between us?" — well_balanced · one_carrying_more → prompt: "One of you may be carrying more — worth a chat?"
- `nourished` "What's been feeding this?" — our_habits · each_other · circumstances · little_lately
- `neglected` "What's been most neglected?" — time_together · communication · follow_through · nothing_major
- `tension` "Has this created any tension?" — none · a_little · noticeable → prompt: "There's some tension here — name it together?"
- `pride` "What can you feel proud of here?" — real_progress · small_wins · showing_up · hard_season
- `change_paths` "Should the Paths beneath this change?" — keep_as_is · tweak · rethink → prompt + shortcut to revisit
- `next_season` "Going into the next season, this should…" — stay_the_focus · grow_in_importance · ease_off · be_retired → prompt: "Is it time to let this Horizon go? That's healthy."
- `support` "What would help most next season?" — more_time · more_honesty · more_patience · more_fun · more_structure

Reflections have no questions — the growth scale only (one tap).

---

## Appendix B — Low-Fidelity Wireframes

> Notation: [icon] vector icon · (btn) button · { } dynamic value · «serif» serif heading · italics helper copy. Light theme only.

**Tab bar:** `[home] [tree] [checkins] [activity] [cog]`

    1. WELCOME / AUTH
    ┌────────────────────────────────┐
    │            [root icon]         │
    │          «Manifesto»           │
    │   A shared space to grow —     │
    │   together.                    │
    │   ┌──────────────────────────┐ │
    │   │ your@email.com           │ │
    │   └──────────────────────────┘ │
    │        ( Continue )            │
    │   We'll email you a code.      │
    └────────────────────────────────┘
    → OTP: «Check your email» · six boxes · ( Verify ) · Resend code

    2. ONBOARDING
    ┌────────────────────────────────┐   ┌────────────────────────────────┐
    │ «What should we call you?»     │   │ «Let's begin»                  │
    │ This is how you'll appear.     │   │ ┌────────────────────────────┐ │
    │ ┌──────────────────────────┐   │   │ │[seedling] Start a shared   │ │
    │ │ {name}                   │   │   │ │ manifesto                  │ │
    │ └──────────────────────────┘   │   │ └────────────────────────────┘ │
    │        ( Continue )            │   │ ┌────────────────────────────┐ │
    └────────────────────────────────┘   │ │[link] Join your partner's  │ │
                                          │ └────────────────────────────┘ │
                                          └────────────────────────────────┘
    INVITE (after Start)                  JOIN
    ┌────────────────────────────────┐   ┌────────────────────────────────┐
    │ «Better together»              │   │ «Join a manifesto»             │
    │ Invite your partner.           │   │ ┌──────────────────────────┐   │
    │        [ QR CODE ]             │   │ │ enter code               │   │
    │ or share this code: {A3F-9KT}  │   │ └──────────────────────────┘   │
    │ ( Copy )   ( Share )           │   │ ──────── or ────────           │
    │ Expires in 5 days.             │   │     ( [camera] Scan QR )        │
    │ ( I'll do this later )         │   │ → "Join {Our Manifesto}?" (Join)│
    └────────────────────────────────┘   └────────────────────────────────┘

    3. ACTIVE-AUTHOR SELECTOR  (only with 2 members; else skipped)
    ┌────────────────────────────────┐
    │ «Who's here right now?»        │
    │ So we know whose words these   │
    │ are.                           │
    │ [leaf] {Name A}                │
    │ [leaf] {Name B}                │
    │ [two-leaves] Together          │
    └────────────────────────────────┘

    4. HOME
    ┌────────────────────────────────┐
    │ {Our Manifesto}        [avatar]│
    │ Editing as: Together ▾         │
    │ «Welcome back»                 │
    │ Tend to what matters today.    │
    │ ┌─ Your manifesto ───────────┐ │
    │ │ 3 Horizons · 6 Paths · 9   │ │
    │ │ Roots        ( Open )      │ │
    │ └────────────────────────────┘ │
    │ ┌─ How we're growing ────────┐ │
    │ │   ╱╲     ╱   (above/on/    │ │
    │ │ ─╱──╲───╱──  below line)    │ │
    │ │ You ↑  Partner ↓  Us → stable│ │
    │ └────────────────────────────┘ │
    │ ┌─ Check-ins ────────────────┐ │
    │ │ [sprout] A Reflection is   │ │
    │ │ ready        ( Begin )     │ │
    │ └────────────────────────────┘ │
    │ ┌─ Recently ─────────────────┐ │
    │ │ You added a Root "Run 3×…" │ │
    │ │ {B} updated "Strong Marr…" │ │
    │ └────────────────────────────┘ │
    │ (solo) Invite your partner →   │
    ├────────────────────────────────┤
    │ [home][tree][checkins][act][cog]│
    └────────────────────────────────┘

    5. MANIFESTO (TREE)
    ┌────────────────────────────────┐
    │ «Our Manifesto»        (+ add) │
    │ Filter: All · Together · Personal│
    │ ┌ [horizon] Strong Marriage    │
    │ │   Together · next 10 yrs     │
    │ │   ╰ [path] Communicate…      │
    │ │   │   ╰ [root] Never go…     │
    │ │   ╰ [path] Protect Time…     │
    │ │       ╰ [root] Device-free   │
    │ ┌ [horizon] Be Healthy         │
    │ │   Personal · {A} · next 5 yrs│
    │ │   ╰ [path] Exercise…         │
    │ │       ╰ [root] Run 3×/week   │
    │  (organic connectors, not an   │
    │   org chart)                   │
    ├────────────────────────────────┤
    │ [home][tree][checkins][act][cog]│
    └────────────────────────────────┘

    6. NODE DETAIL
    ┌────────────────────────────────┐
    │ ‹ back            (edit) (⋯)   │
    │ [horizon]  Together            │
    │ «Strong Marriage»              │
    │ over the next 10 years         │
    │ What we mean                   │
    │  To have a strong and          │
    │  supportive marriage where…    │
    │ What it means for us           │
    │  Ensuring time to talk…        │
    │ Why it matters                 │
    │  If we can't talk we build…    │
    │ ┌ Paths within this ─────────┐ │
    │ │ [path] Communicate Openly →│ │
    │ │ [path] Protect Time →      │ │
    │ │ ( + add a Path )           │ │
    │ └────────────────────────────┘ │
    │ ┌ History ───────────────────┐ │
    │ │ You both added this · Mar 2│ │
    │ │ {A} updated "Why it…" · Mar5│ │
    │ └────────────────────────────┘ │
    └────────────────────────────────┘

    7. NODE EDITOR
    ┌────────────────────────────────┐
    │ ‹ cancel        «New Path»     │
    │ This belongs to:               │
    │  ◉ Together   ○ Personal       │
    │  (if Personal) whose? {A}/{B}  │
    │ Name            [__________]   │
    │ Give it a short, clear name.   │
    │ What we mean    [__________]   │
    │ What it means for us [_______] │
    │ Why it matters  [__________]   │
    │ Time horizon    [ 6 ] months   │
    │        ( Save )                │
    │ (edit) "Life changes — remove  │
    │  this if it no longer fits."   │
    └────────────────────────────────┘

    8. CHECK-INS — hub + flows
    HUB                                   REFLECTION (Roots)
    ┌────────────────────────────────┐   ┌────────────────────────────────┐
    │ «Check-ins»                    │   │ ‹ close    «Reflection» 1/9    │
    │ Small moments to care for what │   │ Editing as: Together           │
    │ you're growing.                │   │ [root] Never go to bed on an   │
    │ ┌ Today ─────────────────────┐ │   │ argument                       │
    │ │ [sprout] Reflection ready  │ │   │ How's this feeling?            │
    │ │           ( Begin )        │ │   │  🌳   🌿   🌱   🍂   🥀        │
    │ └────────────────────────────┘ │   │  one tap → auto-advance        │
    │ ┌ This week ─────────────────┐ │   │  · · · · · · · · ·  (progress) │
    │ │ [leaf] Retrospective Sunday│ │   └────────────────────────────────┘
    │ └────────────────────────────┘ │   end → "A few things worth talking
    │ ┌ This season ───────────────┐ │        about" + node shortcuts
    │ │ [tree] Seasonal in 2 weeks │ │
    │ └────────────────────────────┘ │
    └────────────────────────────────┘

    RETROSPECTIVE (Paths)                 SEASONAL (Horizons, together)
    ┌────────────────────────────────┐   ┌────────────────────────────────┐
    │ ‹ close  «Retrospective» 1/6   │   │ ‹ close      «Seasonal» 1/3    │
    │ [path] Communicate Openly      │   │ A moment to reflect together.  │
    │ Overall?  🌳 🌿 🌱 🍂 🥀        │   │ [horizon] Strong Marriage      │
    │ How consistent this week?      │   │ Still true? 🌳 🌿 🌱 🍂 🥀      │
    │  (○ very ○ some slips ○ rarely)│   │ (radio questions S1–S10, one   │
    │ What got in the way?           │   │  per view, gentle progress)    │
    │  (○ nothing ○ time ○ energy …) │   │ ( Revisit this Horizon → )     │
    │        ( Next → )              │   │        ( Next → )              │
    └────────────────────────────────┘   └────────────────────────────────┘

    9. ACTIVITY
    ┌────────────────────────────────┐
    │ «How we've grown»              │
    │ Every change, together.        │
    │ Today                          │
    │  [+] You added a Root "Run 3×" │
    │  [~] {B} updated a Horizon…    │
    │ Earlier this week              │
    │  [–] You both removed a Root…  │
    │  [+] {B} joined the manifesto  │
    ├────────────────────────────────┤
    │ [home][tree][checkins][act][cog]│
    └────────────────────────────────┘

    10. SETTINGS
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
    │ About · Privacy            ›   │
    │        ( Sign out )            │
    ├────────────────────────────────┤
    │ [home][tree][checkins][act][cog]│
    └────────────────────────────────┘

---

## Appendix C — Use Cases *(double as acceptance criteria)*

> Each is pinned to the performance principles (P1–P10) it serves.

**UC-01 · Begin a shared manifesto** — P1,P6,P10. Sign in → display name → Start → name + Rhythm → Home (solo), with an invite nudge. *Accept:* no creator/admin language; Rhythm persisted; no active-author selector while solo.

**UC-02 · Invite & join** — P1,P10. Share code/QR (single-use, 5-day) → partner signs in, sets name, Joins, confirms. *Accept:* invite expires/one-use; trace "{Name} joined the manifesto"; selector now appears.

**UC-03 · Set the first shared Horizon** — P1,P3. Author Together → add Horizon (Together) → four fields → years. *Accept:* saved shared; unit=years; trace "You both added a Horizon…".

**UC-04 · Add a Personal Horizon** — P3,P10. Add Horizon (Personal → {Name}). *Accept:* owner_id set (semantic only); visible and editable by both; correct attribution.

**UC-05 · Break into Paths & Roots** — P1→P2. Add Paths under a Horizon; Roots under Paths. *Accept:* parent rules enforced; units fixed per layer; organic tree.

**UC-06 · Switch active author** — P6,P10. Header "Editing as ▾" → {A}/{B}/Together. *Accept:* attribution follows selection; no login change; copy adapts.

**UC-07 · See who changed what** — P6,P8. Node Detail History and Activity feed. *Accept:* every change traced with snapshots (survives deletion); warm wording.

**UC-08 · Daily Reflection** — P4,P9. One-tap growth per Root, auto-advance. *Accept:* scores stored (−2..+2); daily ceiling; ~30s; closing prompt summary.

**UC-09 · Weekly Retrospective** — P5,P8. Growth + 2 radio questions per Path. *Accept:* radio-only; "each_other" triggers a prompt; weighted ×3.

**UC-10 · Seasonal, together** — P5,P7,P9. Growth + 5–10 radio questions per Horizon; default Together. *Accept:* weighted ×5; retire/rethink/no_longer surface embrace-change prompts + editor shortcut.

**UC-11 · Spot drift early** — P8. Home growth card: above/on/below the line, per member + overall; wilting/perishing highlighted. *Accept:* baseline=0; rolling window; "what would help?" prompt.

**UC-12 · Notice divergence** — P3,P8,P6. Different growth on a node, or opposite trends → gentle prompt. *Accept:* derived; dismissible; never judgemental; node shortcut.

**UC-13 · Celebrate progress** — P9,P6. Upward trends / sustained Thriving / Seasonal "pride" surfaced warmly. *Accept:* positive states as prominent as negative.

**UC-14 · Evolve with the seasons** — P7. Edit/remove any node with embrace-change copy. *Accept:* trace records evolution gently; no warning/error tone.

**UC-15 · Test the health of the whole** — P1,P3. Filter Together/Personal; observe balance. *Accept:* filter works; shared vs personal counts visible.

**UC-16 · Partner awareness** — P4,P6. Feed shows partner additions, updates, and completed check-ins. *Accept:* events produce feed entries; warm, relational copy.

**UC-17 · Adjust the Rhythm** — P7,P6. Settings → Gentle/Steady/Active. *Accept:* single setting remaps all cadences; persisted; "due" recomputes.

---

## Appendix D — Locale File Structure *(i18n-ready; default `en`)*

All user-facing copy lives here; no hardcoded strings in components.

    terms:        { horizon, path, root, checkins, reflection, retrospective, seasonal }
    termsDesc:    { horizon, path, root }               # helper one-liners
    fields:       { name, statement, implication, rationale }  # + helper text each
    ownership:    { shared: "Together", individual: "Personal" }
    author:       { memberOne, memberTwo, together }
    growth:       { thriving|growing|sprouting|wilting|perishing : { solo, together } }
    actions:      { created, updated, deleted }
    trace:        { "{who} added {name}", "{who} updated {name}",
                    "You both removed {name}", "{who} joined the manifesto" }
    prompts:      { mismatch, wilting, divergence, each_other, no_longer,
                    one_carrying_more, tension, be_retired, rethink }
    onboarding:   { welcome, displayNamePrompt, startVsJoin, invite, nudge }
    rhythm:       { gentle, steady, active }
    empty:        { tree, checkins, activity }           # warm empty-state copy
    common:       { buttons, confirmations }

---
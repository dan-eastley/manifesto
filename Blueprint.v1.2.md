# Manifesto — Build Instructions (v1.2)

> **Changelog v1.1 → v1.2** *(UI/UX refresh — a delta over v1.1; everything not restated here is unchanged)*
> - **"Onboarding" → "Orientation"** everywhere — screens, route (`/orientation`), code, copy. An outdoor word for finding your bearings, in keeping with the nature voice. The old `/onboarding` link redirects.
> - **Orientation ends with a swipe-through primer** — Horizons · Paths · Roots · Check-Ins — skippable, and reopenable from Settings ("How Manifesto works").
> - **Three prompts, not four.** "What we mean" and "What it means for us" merge into **"What this means for {me | us}"**; "Why it matters" becomes **"Why it matters to {me | us}"**. Both are written as **bullet points** (Return adds a point). The voice follows Together / Personal.
> - **Time horizon is a slider** ("What is the time horizon"), bounded by the layer's range, with min/max labels.
> - **Choice cards** are the standard pattern for any either/or choice: side by side, each with an icon, title, short description and radio; the selected card is tinted.
> - **Navigation: four tabs** — Home · **Manifesto** · **Check-Ins** · Settings (the middle two emphasised). The **Activity tab is removed**: the manifesto-wide story moves to a collapsible **"Manifesto Activity"** section at the foot of the Manifesto page. A node's inline History becomes a collapsible **"{Horizon | Path | Root} Activity"**.
> - **Add in context, directly.** The Tree's "+" on a Horizon adds a Path to it, on a Path adds a Root — no intermediate choice. The page-level **Add** starts a Horizon. The editor shows a breadcrumb to the parent and offers **Save** and **Save & add another**.
> - **Manifesto Harmony** replaces the Together/Personal balance line: Horizons / Paths / Roots counted Together and per person.
> - **Sticky top bar** on every signed-in screen: a 32 px mark (placeholder), the manifesto name (one line, truncated), and "You're here as".
> - **Every page title carries a short tagline.** Copy always writes **Manifesto** and **Check-In(s)** capitalised. Manifesto names are limited to **50 characters**.
> - **Visual refresh** (§8 below): Fraunces + Figtree, smaller type with generous space, an 8 px spacing grid, white rounded cards on a soft sage-grey paper, sage "carat" marks, uppercase buttons.

---

## How v1.2 relates to v1.1

v1.2 is a **delta**. v1.1 (and v1.0 by reference, per v1.1's own precedence) remains the full specification; where v1.2 speaks, it wins. Sections below are numbered to match v1.1 and replace only the parts they restate.

---

## 2. Core Concepts — changes

### 2.2 Node Shape (three prompts at every layer) — *replaces v1.1 §2.2*

| User label | Helper text |
|---|---|
| **Name** | Give it a short, clear name. |
| **What this means for {me \| us}** | Describe in your own words what this looks like in everyday life. |
| **Why it matters to {me \| us}** | Describe the reason and rationale behind this. |

- **{me | us}** follows ownership: *us* for Together, *me* for Personal.
- The two descriptive prompts are lists of short points. Return starts a new point; Backspace on an empty point removes it. Stored as newline-separated text, so no schema change.
- Text fields start one line tall and grow as you write.

**Data note.** The `implication` column is retained but no longer written. Existing text in it is folded into `statement` when read, and the column is cleared the next time that statement is saved (see DECISIONS v1.2-2).

---

## 6. Screens & Navigation — changes

Tab bar: **Home · Manifesto · Check-Ins · Settings** — *replaces v1.1 §6's five tabs.* Manifesto and Check-Ins are emphasised (circular icon).

- **Top bar (all signed-in screens):** 32 px logo placeholder · manifesto name (single line, ellipsis) · "You're here as". Sticky.
- **Orientation** *(was Onboarding)* — display name → **Begin your journey** (choice cards: *Start a new Manifesto* / *Join existing Manifesto*) → Start: name (≤50) + Rhythm (choice cards with icons) → invite card · Join: code → confirm → **primer** → Home.
- **Manifesto (Tree)** — title + tagline + **Add** (a Horizon); filter All / Together / Personal; per-node "+" adds the next layer down directly; **Manifesto Harmony** card; collapsible **Manifesto Activity** (the former Activity screen, including the per-person filter and load-more). `/activity` deep-links to it, opened.
- **Node Detail** — back · edit (pencil) · remove; breadcrumb to the parent; the prompts as bullet lists; "Paths within this Horizon" / "Roots within this Path"; collapsible "{Term} Activity".
- **Node Editor** — breadcrumb to the parent; Together/Personal as choice cards; Name; *Add detail* reveals the two bullet prompts and the time slider; **Save** · **Save & add another** (new entries only; keeps ownership and time, clears the rest).
- **Settings** — adds **How Manifesto works** (reopens the primer). Edit sheets show the field's title once.

### Manifesto Harmony

A small table: rows Horizons / Paths / Roots; columns **Together** and each member by display name (solo: **Personal**). Counts only — never a score, never a colour per person. It answers v1.1 §2.3's signal ("too little Together … everything identical …") by showing, not judging.

---

## 7. Authentication & Orientation — *renames v1.1 §7 "Authentication & Onboarding"*

Unchanged in behaviour apart from the primer at the end. Wherever v1.1 or v1.0 says "onboarding", read **Orientation**.

---

## 8. Design System — additions

- **Typography:** **Fraunces** for titles, **Figtree** for everything else. Sizes step down a notch from v1.1's build (body 15 px, titles 28 px); whitespace is kept.
- **Spacing:** 8 px increments throughout.
- **Palette** (tokens unchanged in name): paper `#EEF0EC`, surface white, ink `#1E1F1C`, moss `#4C6640`, sage `#C9D7AE` / soft `#E6EDDA` / deep `#7A9656`, earth `#8A5A3C` for errors. Still one palette for everyone.
- **Cards:** white, 24 px radius, no borders; selected choice cards tinted sage-soft with a sage-deep outline.
- **Carats:** small sage marks — leaf bullet, arrow on forward buttons, back chevron, calendar for time, heart for Together, pencil for edit.
- **Buttons:** uppercase, small, letter-spaced, fully rounded. Primary = sage fill; secondary = outline.
- **Icons:** placeholders (32 × 32 on choice cards, 24 × 24 on Rhythm options) until final artwork.

---

## Appendix B — Wireframe deltas

- **B2 Orientation:** title "Begin your journey"; two choice cards side by side; content sits at the top of the page, never vertically centred; no repeated title inside the invite card.
- **B4 Tree:** no add-sheet; Harmony card; Activity collapsible at the foot.
- **B6 Editor:** see §6 above.
- **B11 Activity:** now a section of B4, not a screen.

## Appendix C — Use-case deltas

- **UC-01:** "Begin" reads "Begin your journey"; Orientation ends with the primer (skippable).
- **UC-05:** "+" on a Horizon / Path opens the editor for its child directly, with a breadcrumb back to the parent.
- **UC-15:** the balance line is replaced by Manifesto Harmony.
- **UC-16 / UC-07:** "the Activity screen" means the Manifesto Activity section.

## Appendix D — Locale deltas

- `onboarding.*` → `orientation.*`; new `tutorial.*`, `tree.harmony*`, `editor.saveAndAnother`, `editor.parentCrumb`, `editor.tagline.*`.
- `fields.implication` removed; `fields.statement.label` / `fields.rationale.label` become `{ shared, individual }`.
- `nav.activity` removed; `tree.balance`, `tree.addToTitle`, `tree.addPathHere`, `tree.addRootHere` removed.

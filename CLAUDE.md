# CLAUDE.md

## What this repo is

**Manifesto** — a calm, shared app where a couple grow a living picture of their life together (Horizons → Paths → Roots) and tend it with gentle check-ins.

The app is specified by the **Blueprint**. The Blueprint is the build spec: treat it as the source of truth for product behaviour, architecture, data model, screens, copy and scope.

**Status:** MVP built to Blueprint v1.8 (v1.1 + the v1.2 UI/UX refresh + the v1.3 Check-In and look-and-feel round + the v1.4 icon and identity round + the v1.5 Home, wording and dialog round + the v1.6 cards, tables and data round + the v1.7 data card follow-up + the v1.8 order and sign-out round) — see `README.md`, `DECISIONS.md` and `docs/ACCEPTANCE.md`.

## The Blueprint

Current version (loaded below): **`Blueprint.v1.8.md`** — a delta over `Blueprint.v1.7.md`, over `Blueprint.v1.6.md`, over `Blueprint.v1.5.md`, over `Blueprint.v1.4.md`, over `Blueprint.v1.3.md`, over `Blueprint.v1.2.md`, over `Blueprint.v1.1.md`; all eight are loaded.

@Blueprint.v1.8.md
@Blueprint.v1.7.md
@Blueprint.v1.6.md
@Blueprint.v1.5.md
@Blueprint.v1.4.md
@Blueprint.v1.3.md

@Blueprint.v1.2.md

@Blueprint.v1.1.md

### Precedence between versions

v1.1 is a revision of `Blueprint.v1.0.md`, not a full rewrite. Resolve conflicts like this:

0. **v1.8 wins** wherever it speaks (people before Together in charts and tables, Activity on node pages, Sign out in the header). **v1.7 wins** next, wherever it speaks (fully dark data cards, shorter graphs, round voice dots, 26rem foot, no card shadow). **v1.6 wins** next, wherever it speaks (voice colours, one graph per voice, flat data style, top-anchored dialogs, halved radius). **v1.5 wins** next, wherever it speaks (Home card format, activity names and colour, How/Why prompts). **v1.4 wins** next, wherever it speaks (Lucide icons, the tree-deciduous mark, the sign-in tagline, plain tree connectors). **v1.3 wins** next, wherever it speaks (Check-In voice and history, one Horizon at a time, per-Check-In trend line, revised question options, landscape palette, Add to Home Screen). It is a delta over v1.2. **v1.2 wins** next, wherever it speaks (Orientation not Onboarding, three prompts not four, four tabs with Activity on the Manifesto page, the visual refresh). It is a delta: for anything it doesn't restate, read v1.1.
1. **v1.1 wins over v1.0** wherever it speaks (renames, new sections, changed rules — e.g. "Remove" not "Delete", "You're here as" not "Editing as", soft delete, per-manifesto Rhythm, trend shape with no arrows).
2. **Read v1.0 for content v1.1 inherits by reference:**
   - Appendix A — seed data **and the check-in question sets** (v1.0 §Appendix A, incl. "Check-in Question Sets")
   - Appendix C — use cases UC-01…UC-17 (v1.1 only lists new/updated ones)
   - Appendix D — v1.0 locale keys that v1.1 marks as "retained"
   - Fuller detail v1.1 condensed (e.g. v1.0 §8 Design System, §0 "Build" principles)
3. Where v1.0 content contradicts a v1.1 rule, apply the v1.1 rule to it (e.g. a v1.0 use case that says "delete" or "Editing as").

### Working rules

- **§0 Guiding Principles are authoritative** — when the spec is silent or ambiguous, choose what best serves them (equality, no judging/scoring of partners, transparency, embrace change, warm human tone).
- **Never surface backend terms** (strategy/principle/guardrail, member_one/member_two, enums) in the UI — all user-facing copy goes through the locale layer (Appendix D).
- **Respect MVP scope (§10).** Backlog items are "reserve, don't build" — model the data so they can be added later, but don't implement them.
- **Don't invent answers to Appendix F open questions** (realtime provider, presence timeout, conflict UX, scoring examples, config content, final copy, trend spec). Raise them with the user, propose a default, and record the decision.
- Acceptance criteria = the use cases in Appendix C (both versions, per the precedence above).

### Branches and environments

`feature/<name>` → PR into `develop` (preview deploy plus its own Neon branch) → release PR `develop` → `main` (production). Merge features with a squash, and releases with a merge commit. Never push to `main` or `develop` directly. The full map is in `docs/ENVIRONMENTS.md`.

### Changing the Blueprint

- Don't edit a published Blueprint version in place. Revisions go in a new `Blueprint.vX.Y.md` with a changelog at the top, matching v1.1's style.
- When a new version becomes current, update the `@` import and "Current version" line above.

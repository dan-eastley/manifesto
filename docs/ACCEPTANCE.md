# Acceptance: use cases → evidence

The use cases (Blueprint v1.0 Appendix C, with v1.1 updates) are the acceptance criteria.
**Automated** means a Vitest test that runs against real Postgres (PGlite), using the real migrations. **Screen** means the behaviour lives in the UI and is checked by hand against the wireframe.

| UC | Acceptance | Automated | Screen |
|---|---|---|---|
| 01 Begin a shared manifesto | Name first; Rhythm persisted; solo; no creator/admin language; no author selector while solo | `onboarding.test` "needs a display name…", `nodes.test` "Together only once paired" | B2 `OnboardingScreen`, B3 solo, the Header hides the switch when solo |
| 02 Invite & join | Single-use; expires in 5 days; "{Name} joined"; selector appears | `onboarding.test` (4 invite tests), `acceptance.test` story includes `joined` | B10 `InviteCard`, B2 Join → confirm |
| 03 First shared Horizon | Saved shared; unit = years; "You both added…" | `nodes.test` parent rules (unit fixed by type) | B6 `NodeEditorScreen`, `traceLine` |
| 04 Personal Horizon | Owner semantic only; both can edit; correct attribution | `nodes.test` "Personal needs a member owner", "ownership never gates edits" | B6 "Whose is it?" |
| 05 Paths & Roots | Parent rules; fixed units; organic tree | `nodes.test` "Horizon has no parent…", "time value must be in range…" | B4 `TreeScreen`, add-in-context sheet |
| 06 Active author | Attribution follows the selection; no login change; "You're here as" | `acceptance.test` story authors; `nodes.test` author rules | Header `AuthorSwitch` (`session.tsx`) |
| 07 Who changed what | Every change traced, with snapshots that survive removal | `acceptance.test` "every change, join and check-in…", `nodes.test` trace | B5 History, B11 |
| 08 Daily Reflection | −2…+2 stored; daily ceiling; auto-advance; prompt summary | `checkins.test` "records weighted scores, upserts within a period…" | B8 `CheckinFlowScreen` |
| 09 Weekly Retrospective | Radio-only; `each_other` prompt; ×3 | `prompts.test` "question answers trigger their prompts", `scoring.test` multipliers | B9 (growth + 2 questions per view) |
| 10 Seasonal, together | ×5; default Together; retire/rethink/no_longer prompts with an editor shortcut | `scoring.test`, `prompts.test` | B9 one question per view with Skip; "Revisit this Horizon →"; prompt **Open** goes to detail → Edit |
| 11 Spot drift | Above/on/below the line per member + overall; baseline 0 | `scoring.test` (5 trend tests) | B3 "How we're growing" (`Sparkline`) |
| 12 Divergence | Derived; dismissible; never judgemental | `prompts.test` "mismatch…", "divergence…"; `scoring.test` "flags divergence…" | B8 summary **Not now** |
| 13 Celebrate | Positives as prominent as negatives | `prompts.test` "thriving (+2) celebrates" | Summary celebrate cards share the same layout |
| 14 Evolve (Remove) | Soft delete; one-transaction cascade; trace kept; gone from Tree and scoring | `nodes.test` "soft remove…", `checkins.test` "removed entries leave scoring…" | B5 / B6 remove sheet with cascade note |
| 15 Health of the whole | Together/Personal filter; counts visible | (UI only) | B4 filter + "{n} Together · {n} Personal" |
| 16 Partner awareness | Feed shows partner adds, updates and check-ins | `acceptance.test` story | B11 `ActivityScreen` (filter per person, load more) |
| 17 / 21 Rhythm | One per-manifesto setting; future only | `cadence.test` "rhythm change is forward-only", `checkins.test` rhythm | B12 `SettingsScreen` |
| 18 Two devices | Presence notice; live update; LWW; both traced | `acceptance.test` "edits emit change signals; presence is advisory…" | B5 presence notice, editor heartbeat, `useRealtime` invalidation |
| 19 Overdue | Calm; dismissible; on app open only | `checkins.test` "home overview… gentle overdue" | B3 (once per session) |
| 20 Nothing set up | No Reflection without Roots; warm empty state | `cadence.test` "a level with no nodes…", `checkins.test` NO_LAYER | B7 empty state |
| 22 Mis-tap | Back one / undo; nothing saved for the reverted item | (UI only: nothing is sent until Finish) | B8 "‹ back one" / "Undo last tap" |

Also covered: manifesto isolation (`nodes.test` "manifestos are isolated…"), the Appendix A seed (`seed.test`), and that no intimate content goes into realtime signals (`acceptance.test`).

**Not yet automated:** browser end-to-end runs of the screens. These need Clerk test keys; Playwright with Clerk's testing tokens is the next step once keys exist.

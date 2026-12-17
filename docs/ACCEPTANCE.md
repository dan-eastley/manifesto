# Acceptance: use cases → evidence

The use cases (Blueprint v1.0 Appendix C, with v1.1 and v1.2 updates) are the acceptance criteria.
**Automated** means a Vitest test that runs against real Postgres (PGlite), using the real migrations. **Browser** is the Playwright spec that drives the real UI for that use case (`e2e/specs`, run one with `npm run test:e2e -- --grep @UC-NN`). **Screen** is where the behaviour lives in the UI. See [TESTING.md](TESTING.md).

| UC | Acceptance | Automated | Browser | Screen |
|---|---|---|---|---|
| 01 Begin a shared manifesto | Name first; Rhythm persisted; solo; no creator/admin language; no author selector while solo | `orientation.test` "needs a display name…", `nodes.test` "Together only once paired" | `uc01-begin` | B2 `OrientationScreen`, B3 solo, the Header hides the switch when solo |
| 02 Invite & join | Single-use; expires in 5 days; "{Name} joined"; selector appears | `orientation.test` (4 invite tests), `acceptance.test` story includes `joined` | `uc02-invite-join` | B10 `InviteCard`, B2 Join → confirm |
| 03 First shared Horizon | Saved shared; unit = years; "You both added…" | `nodes.test` parent rules (unit fixed by type) | `uc03-shared-horizon` | B6 `NodeEditorScreen`, `traceLine` |
| 04 Personal Horizon | Owner semantic only; both can edit; correct attribution | `nodes.test` "Personal needs a member owner", "ownership never gates edits" | `uc04-personal-horizon` | B6 "Whose is it?" |
| 05 Paths & Roots | Parent rules; fixed units; organic tree | `nodes.test` "Horizon has no parent…", "time value must be in range…" | `uc05-paths-roots` | B4 `TreeScreen` ("+" opens the child editor directly), B6 breadcrumb and Save & add another |
| 06 Active author | Attribution follows the selection; no login change; "You're here as" | `acceptance.test` story authors; `nodes.test` author rules | `uc06-active-author` | Header `AuthorSwitch` (`session.tsx`) |
| 07 Who changed what | Every change traced, with snapshots that survive removal | `acceptance.test` "every change, join and check-in…", `nodes.test` trace | `uc07-who-changed-what` | B5 History, B11 |
| 08 Daily Reflection | −2…+2 stored; daily ceiling; auto-advance; prompt summary | `checkins.test` "records weighted scores, upserts within a period…" | `uc08-daily-reflection` | B8 `CheckinFlowScreen` |
| 09 Weekly Retrospective | Radio-only; carat options with descriptions; no blame prompt (v1.3); ×3 | `prompts.test` "question answers trigger their prompts", `scoring.test` multipliers | `uc09-weekly-retro` | B9 (growth + 2 questions per view) |
| 10 Seasonal | ×5; voice chosen on the hub; one Horizon at a time; help and View details (v1.3); retire/rethink/no_longer prompts | `scoring.test`, `prompts.test` | `uc10-seasonal` | B9 one question per view with Skip; "?" help and **View details** sheet; between-Horizon pause; prompt **Open** goes to detail → Edit |
| 11 Spot drift | Above/on/below the line per member + overall; baseline 0; one point per Check-In (v1.3) | `scoring.test` (trend + per-Check-In shape tests) | `uc11-13-trends-prompts` | B3 "How we're growing" (`Sparkline`) |
| 12 Divergence | Derived; dismissible; never judgemental | `prompts.test` "mismatch…", "divergence…"; `scoring.test` "flags divergence…" | `uc11-13-trends-prompts` | B8 summary **Not now** |
| 13 Celebrate | Positives as prominent as negatives | `prompts.test` "thriving (+2) celebrates" | `uc11-13-trends-prompts` | Summary celebrate cards share the same layout |
| 14 Evolve (Remove) | Soft delete; one-transaction cascade; trace kept; gone from Tree and scoring | `nodes.test` "soft remove…", `checkins.test` "removed entries leave scoring…" | `uc14-remove` | B5 / B6 remove sheet with cascade note |
| 15 Health of the whole | Together/Personal filter; counts visible | (UI only) | `uc15-health` | B4 filter + Manifesto Harmony card |
| 16 Partner awareness | Feed shows partner adds, updates and check-ins | `acceptance.test` story | `uc16-partner-awareness` | B11 `ActivityFeed` in the Manifesto Activity section of `TreeScreen` (filter per person, load more) |
| 17 / 21 Rhythm | One per-manifesto setting; future only | `cadence.test` "rhythm change is forward-only", `checkins.test` rhythm | `uc17-21-rhythm` | B12 `SettingsScreen` |
| 18 Two devices | Presence notice; live update; LWW; both traced | `acceptance.test` "edits emit change signals; presence is advisory…" | `uc18-two-devices` (LWW + refetch; live presence needs Pusher) | B5 presence notice, editor heartbeat, `useRealtime` invalidation |
| 19 Overdue | Calm; dismissible; on app open only | `checkins.test` "home overview… gentle overdue" | — (needs server time travel; service test covers it) | B3 (once per session) |
| 20 Nothing set up | No Reflection without Roots; warm empty state | `cadence.test` "a level with no nodes…", `checkins.test` NO_LAYER | `uc20-nothing-set-up` | B7 empty state |
| 22 Mis-tap | Back one / undo; nothing saved for the reverted item | (UI only: nothing is sent until Finish) | `uc22-mis-tap` | B8 "‹ back one" / "Undo last tap" |

Also covered: manifesto isolation (`nodes.test` "manifestos are isolated…"), the Appendix A seed (`seed.test`), and that no intimate content goes into realtime signals (`acceptance.test`).

Also at the API layer (`tests/api`): every procedure refuses signed-out callers and non-members, manifestos are isolated from each other over every procedure, invites are single-use/expiring/not-your-own, and errors map to the right HTTP status without leaking detail.

v1.3 additions: Check-In History (`checkins.test` "check-in history (v1.3)"; B7 History section → B7a entry), the hub's voice chooser and flow voice chip (`uc10-seasonal`), and remembered expand/collapse state (`ui/lib/persist.ts`).

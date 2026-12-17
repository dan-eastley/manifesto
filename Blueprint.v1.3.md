# Manifesto — Build Instructions (v1.3)

> **Changelog v1.2 → v1.3** *(Check-In and look-and-feel round — a delta over v1.2; everything not restated here is unchanged)*
> - **Check-Ins say whose they are.** The hub asks *"How are you checking in?"* (Together, or just one of you). The flow shows a **Together Check-In** / **Personal Check-In · {name}** chip, and each item says which Manifesto it belongs to: **Together Manifesto** or **Personal Manifesto · {name}**. A Seasonal no longer forces Together.
> - **Seasonal, one Horizon at a time.** After each Horizon: "{name} — tended", then **Start the next Horizon** or **Finish for now** (saves what's done).
> - **Help and details in the flow.** A "?" beside the level explains it (e.g. *What is a Seasonal?*). **View details** opens the item's points, ownership and time in a sheet, with a link to open it.
> - **Every step scrolls to the top.**
> - **Questions:** each has a short description. Options carry a carat. Consistency is **Consistent · Slippage · Rarely**. Blockers are **Nothing · Time · Energy · Motivation · Circumstance**. "Each other" is removed (this isn't about blame), and so is its prompt.
> - **Check-In History:** a collapsible section on the Check-Ins page. Each past Check-In opens to its results and its talking points, so a couple can come back to them later.
> - **Trend line = one point per Check-In**, rising or falling with each, replacing weekly buckets.
> - **"Recently" on Home:** collapsible, with the same rows as Manifesto Activity. Check-Ins use the Check-In icon and say "completed a {level} Check-In". Changes use the Horizon/Path/Root icon.
> - **Every expand/collapse remembers its state** on the device (Tree branches, Activity, History, Recently, the Home invite).
> - **Manifesto Harmony:** Together, then Personal per member, each named (solo too).
> - **Look and feel:** the landscape (#5) is the app background, pinned to the bottom. The paper is **#FFF1D3** and the green is **#C9CB8E**, with other colours sampled from the landscape. Item borders are gone. Plants are used sparingly as accents: Home cards, the Together/Personal choice, and the app mark. There are two button shades: plain sage, and a deeper sage for primary.
> - **Overall growth** options get a radio indicator. Their icons are placeholders until an on-brand set exists.
> - **Together/Personal copy:** *"Something we share and grow towards together — as one team."* / *"Something to align my own journey to — still tended to together."* The extra Personal note is removed.
> - **Add to Home Screen:** a web app manifest and icons, so the site installs on a phone like an app. No native app and no offline mode.

---

## How v1.3 relates to v1.2

v1.3 is a **delta**. v1.2 (with v1.1 and v1.0 by reference) remains the full specification. Where v1.3 speaks, it wins.

---

## 2. Core Concepts — changes

### 2.8 Trend shape — *replaces the "shape" part of v1.1 §2.8 / DECISIONS #5*

- The rising / steady / softening comparison is unchanged: a 28-day window against the previous one, deadband ±0.25.
- The **shape** is one point per Check-In session (entries sharing level, voice and time). Each point is that session's normalised mean. The shape shows the most recent 12, oldest to newest, read from up to a year back.
- It is still a shape only: no axes, numbers or arrows. Each point is drawn as a dot, so a single Check-In is visible.

### 2.9 Seasonal — *amends v1.1 §2.9*

- Seasonal is still "a moment to reflect", but the voice is chosen on the hub, like every other level.
- The flow takes **one Horizon at a time**. Between Horizons it pauses and offers *Start the next Horizon* or *Finish for now*.
- "Is this shared fairly between us?" is asked only for Together Horizons.

### 2.10 Prompts — *amends*

- The `each_other` prompt is removed. Blockers never raise a prompt.

### Appendix A — question sets — *amends*

| Question | Options |
|---|---|
| How consistent did this feel? | Consistent · Slippage · Rarely |
| What got in the way most? | Nothing · Time · Energy · Motivation · Circumstance |

Every question has a one-line description (`questions.<key>.desc`).

---

## 5. Screens — changes

- **B3 Home.** Each card has a plant on the left. "Open" uses the plain sage button. The trend is per Check-In. **Recently** is collapsible and uses the Activity row (icon, sentence, time).
- **B4 Tree.** Branch collapse state persists. **Harmony** columns: Together, then "Personal / {name}" for each member.
- **B6 Editor.** The Together/Personal cards show plants (13_4 Together, 5_6 Personal). The extra Personal note is removed.
- **B7 Check-Ins hub.** A voice chooser, shown when paired. A collapsible **Check-In History** (load more).
- **B7a Check-In History entry** *(new, `/checkins/history/{id}`)*. Level, voice and time; each item's growth and noted answers; the talking points re-derived from what was recorded (divergence isn't replayed, since it's a live trend). Removed items are shown but not linked.
- **B8/B9 Flow.** It sits on a paper card over the landscape. It shows the voice chip, the item's Manifesto tag, a help "?", View details, and scroll to top on every step. Growth options have a radio and a placeholder icon.

## 8. Design system — changes

- **Palette** (`config/palette.json`, shared by Tailwind and inline colours):

  | Token | Colour |
  |---|---|
  | paper | #FFF1D3 |
  | surface | #FFFBE8 |
  | ink | #0D313C |
  | muted | #466661 |
  | sage | #C9CB8E |
  | sage-soft | #ECEBCC |
  | sage-deep | #B4B97A |
  | moss | #2A5859 |
  | moss-deep | #1A484D |
  | olive | #8D9757 |
  | earth | #8A5A3C |
  | earth-soft | #FFDFB4 |

- **Background:** `ui/svg/landscapes/5_70s_backgrounds.svg`, fixed to the bottom of the viewport. Content scrolls over it.
- **Buttons:** primary uses sage-deep and secondary uses sage. Neither has a border.
- **Choices:** selection is a soft sage fill, not a border.
- **Plants** (`ui/svg/plants`) are decorative and hidden from assistive tech.

## 3. Platform — changes

- **Add to Home Screen.** `app/manifest.ts` sets standalone display, the paper theme and `start_url` `/home`. Icons are rendered from plant 7_6. `appleWebApp` metadata and `app/apple-icon.png` cover iOS.
- **No service worker.** The app needs the network.

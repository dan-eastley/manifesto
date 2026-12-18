# UX / UI / CX review against the use cases

Reviewed on 18 Dec 2026 against [USE-CASES.md](USE-CASES.md), on develop at `85a8978`. Every screen was captured at 420×900 (phone) and 1280 (desktop) with a paired couple (Sam and Jo), a solo person (Alex), planted Together and Personal entries, and Reflections by both partners.

**Scope.** Refinements only: copy, hierarchy, consistency, feedback and polish of what already exists. No new features, no new screens and no Blueprint scope changes. Each item names the use case it serves so it can be approved or rejected on its own.

**Overall.** The core loop holds up well. Planting is quick, the tree reads as something growing, Check-Ins feel calm, and the prompts are kind and specific. Most findings are about **progress and next-step clarity inside Check-Ins** and **small copy inconsistencies** that weaken the voice.

Effort: **S** is copy or a one-line change, **M** is a component tweak, **L** touches a flow.

---

## High: affects whether people finish or understand

| # | UC | Where | What we saw | Recommendation | Effort |
|---|---|---|---|---|---|
| R1 | UC-10 | Seasonal flow | Progress reads **"1/22"** with 22 dots for just two Horizons, because it counts every question screen (11 per Together Horizon). It makes a calm, take-your-time moment look like a long form, and it undercuts "Just this one Horizon for now". | Count Horizons, not screens: "Horizon 1 of 2". Show the dots for the current Horizon's questions only, so they reset at each "tended" pause. | M |
| R2 | UC-09, UC-10 | Retrospective and Seasonal | **Next** is a small pill at the bottom right, below up to eight options, and greyed out with no reason. Reflection's **Finish** is a full-width button. The same action looks different by level. | One full-width primary button in the same place at every level (Next, then Finish). When it's unavailable, say why underneath in muted text, e.g. "Choose one for each question". | M |
| R3 | UC-39 | Home, Check-Ins card | Two ready levels with a **Begin** and an **Open** button side by side. It isn't clear what Begin starts. | Name the action: "Begin Retrospective" (the first ready level). Keep Open for the hub. | S |
| R4 | UC-12, UC-13 | Check-In summary | The title "A few things worth talking about" wraps to two lines with no gap above its tagline, and the screen has no header like every other page. It's the payoff moment and reads as cramped. | Use the standard page header (title, tagline, the same spacing). Shorten the title to "Worth talking about", which already matches the history page. | S |
| R5 | UC-11 | Home, How we're growing | The Together row shows "Not enough yet to see a shape" and then an empty, labelled chart row. With a single Check-In, each person's chart is a flat line across the full width with one dot in the middle, which reads as more data than exists. | Hide a chart row that has no points (the summary line already says why). With one point, draw only the dot, no line. | S |

## Medium: consistency and voice

| # | UC | Where | What we saw | Recommendation | Effort |
|---|---|---|---|---|---|
| R6 | UC-14 | Remove sheet | "Nothing is lost. You can revisit removals later" promises something that doesn't exist as a place. The toast afterwards says, correctly, "Its story stays in your Manifesto Activity". "What grows beneath it (3)" is also hard to parse. | "Nothing is lost. Its story stays in your Manifesto Activity". "The 3 Paths and Roots beneath it go too". | S |
| R7 | UC-16, UC-06 | Manifesto Activity | The section tagline "Every change to your Manifesto, newest first" is followed by a second subtitle, "Every change, together". The filter says **Us**, where every other screen says **Together**. | Remove the inner subtitle. Rename the filter to "Together". | S |
| R8 | UC-06 | "Who's here right now?" sheet | "This just tells your story who made each change" doesn't read cleanly. | "This only sets whose name goes on each change. Switch any time." | S |
| R9 | UC-32 | Check-Ins voice chooser | "Your own view of the Together Manifesto and your Personal Manifesto" is long and implies two Manifestos. | "Everything Together, plus your Personal Horizons, Paths and Roots". | S |
| R10 | UC-29 | Editor | The label "What is the time horizon" has no question mark and uses lowercase "horizon" on Paths and Roots, which clashes with the Horizon term. | Per layer: Horizon "How far ahead?", Path "For how long?", Root "How often?" | S |
| R11 | UC-20 | Check-Ins empty state | **Go to your Manifesto** uses a plus icon, which means "add" everywhere else. | Use the arrow icon used by other navigation buttons. | S |
| R12 | UC-03, UC-30 | "Saved" toast | On phones the toast sits on top of the header title. | Place it below the header so it never covers the Manifesto name. | S |
| R13 | UC-01 | Begin together | "Start a new Manifesto" uses a sparkles icon, the only decorative icon in the app. | Use the sprout or plus icon so it matches "Plant your first Horizon". | S |

## Low: polish

| # | UC | Where | What we saw | Recommendation | Effort |
|---|---|---|---|---|---|
| R14 | UC-26 | Solo Home | The invite card embeds the full QR, code, Copy, Share and New code, so a solo Home is mostly an invite. Orientation has just shown the same thing. | Keep the code with Copy and Share on Home and move the QR behind "Show QR". The full card stays in Settings. | M |
| R15 | UC-02 | Invite page once paired | "You're both here" is a title and one line on an empty page. It's only reachable by link, since Settings hides the row once paired. | List both members with their colour dots and a Back to Settings, or send this route to Settings. | S |
| R16 | UC-17 | Settings, Rhythm | All three options share the same calendar icon and their descriptions wrap to three lines. | Drop the repeated icon and let the descriptions use the width (two lines). | S |
| R17 | UC-05, UC-31 | Manifesto tree | Path and Horizon rows have a "+" button. Root rows have nothing, so it's unclear they're tappable. Entry pages use a trailing arrow for the same thing. | Add the same trailing arrow to Root rows. | S |
| R18 | UC-43, UC-41 | Sign out | Paused Check-In drafts stay in this browser's storage after signing out. On a shared device, someone else's answers sit on the machine. | Clear this person's Check-In drafts on sign out. (This is also part of the robustness review.) | S |

## Seen and left alone

- **Welcome, Orientation and the primer** are clear, short and on voice.
- **The Reflection flow** (one tap, auto-advance, Back one and Undo last tap) is the strongest screen in the app.
- **Prompt cards** give celebration and drift the same weight, as UC-13 requires.
- **Past Check-In entries** read well. Showing "Personal Check-In · Jo" makes the voice clear.
- **Seasonal length**: ten questions per Together Horizon is Blueprint scope. R1 makes it feel shorter without removing anything.
- **Desktop** is a centred phone-width column. That's deliberate for a two-person, phone-first app.

## Test gaps found while mapping

Listed in [USE-CASES.md Part 3](USE-CASES.md#part-3--evidence-and-gaps): browser specs for past Check-In entries (UC-38), sign out (UC-43), Check-In early (UC-35), harmony counts (UC-40), written points (UC-28) and the offline banner (UC-44).

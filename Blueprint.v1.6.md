# Manifesto — Build Instructions (v1.6)

> **Changelog v1.5 → v1.6** *(Cards, tables and data round. This is a delta over v1.5; anything not restated here is unchanged.)*
> - **Every titled card and section has a tagline**, one line set tight under its title.
> - **Harmony tables.** The Manifesto page counts entries per layer. The Check-Ins page counts Check-Ins per level, using the same table. Each table has a share bar, then one row per layer or level, with a column for Together and one for each person.
> - **Home cards.**
>   - *Your Manifesto* shows Horizons, Paths and Roots side by side. Each has a larger icon, with its count set next to the word ("**2** Horizons").
>   - *Check-Ins* always ends with **Open**, plus **Begin** when a Check-In is ready.
> - **Card actions sit at the right.** Open, Begin and Check-In early pills align to the right edge of their card.
> - **Activity sections look the same on all three pages** (Home, Manifesto, Check-Ins). Each has a rule above it and the pale green field (`lime`). The Check-Ins section loses its plant.
> - **Dialogs are anchored near the top**, 64px down, so a phone keyboard can't cover them. This supersedes v1.5's centred dialogs. Notices ("Saved") also appear at the top.
> - **Pages end with 32rem of space**, so the whole landscape shows under the content.
> - **Data panels are dark.** Graphs and Harmony tables sit on an inset panel in the landscape's dark blue (**#0D313C**, palette `night`). Text on it is paper and a pale sage.
> - **Together and each person have a colour.** This supersedes "never assign a colour to a person" (v1.0 §8, v1.1, v1.2). See *Voice colours* below.
> - **Home graphs, one per voice.** *How we're growing* shows a summary row for each voice ("where each of you sits"), then one graph for Together and one per person, each in its voice colour. A solo Manifesto shows one graph.
> - **Flat style for data.** Gradients are gone from graphs and share bars. They use block colours and lines only.
> - **Cards are lighter.** Corner radius is halved (cards 12px, panels and controls 8px). Every card has a very subtle all-round shadow to lift it off the background.

---

## How v1.6 relates to v1.5

v1.6 is a **delta**. v1.5, together with v1.4, v1.3, v1.2, v1.1 and v1.0 by reference, remains the full specification. Where v1.6 speaks, it wins.

---

## Voice colours

Graphs and tables need to tell the voices apart, so each voice has a colour:

| Voice | Colour | Palette key |
|---|---|---|
| Together | #86A845 (moss green) | `seriesTogether` |
| First person to join | #4E9FD6 (sky) | `seriesMembers[0]` |
| Second person | #E3795C (coral) | `seriesMembers[1]` |
| Third person *(reserved)* | #B37BD0 (heather) | `seriesMembers[2]` |
| Fourth person *(reserved)* | #C29029 (gold) | `seriesMembers[3]` |

Rules:

- **Order, not rank.** Colours follow the order people joined. No colour means better or worse, and a person keeps their colour wherever they appear.
- **Colour marks identity only.** Every coloured mark sits beside the person's name or "Together". Numbers and names stay in the text colours, never in the series colour.
- **Still shape only.** The graphs keep v1.3's rule: no axes, numbers or arrows. Nothing compares or scores one partner against the other.
- The palette is checked for colour-blind separation against the dark panel. Four people are allowed for, but the MVP still has at most two (§10). Slots 3 and 4 are reserved, not built.

## Design tokens — changes

| Token | Was | Now |
|---|---|---|
| `night` | *(new)* | #0D313C, data panel surface |
| `nightLine` | *(new)* | #2F4C51, hairlines on the panel |
| `nightMuted` | *(new)* | #C9CB8E, secondary text and icons on the panel |
| `seriesTogether`, `seriesMembers` | *(new)* | See *Voice colours* |
| Card radius | 24px | 12px |
| Panel and control radius | 16px | 8px |
| Card shadow | none | `0 0 0 1px rgba(13,49,60,.04), 0 1px 6px rgba(13,49,60,.06)` |
| Data card surface | soft sage #ECEBCC (v1.5) | page card, with a dark `night` panel inset |

## Copy — changes (`config/locale/en.ts`)

| Key | Was | Now |
|---|---|---|
| `home.seriesOverall` | Us | *(removed: a solo Manifesto's graph is labelled with the person's name)* |
| `home.growingSummary` | *(new)* | Where each of you sits *(accessible name of the summary list)* |

## Tooling

- `npm run db:seed-history` writes about a year of sample Check-Ins (all three levels, every voice, varied answers) to the only Manifesto in a database, so the graphs and tables can be seen with real-looking data. `-- --manifesto <id>` picks one Manifesto when there are several. `-- --remove` takes the sample history out again and leaves real Check-Ins alone.

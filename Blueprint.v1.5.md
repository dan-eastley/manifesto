# Manifesto — Build Instructions (v1.5)

> **Changelog v1.4 → v1.5** *(Home, wording and dialog round. This is a delta over v1.4; anything not restated here is unchanged.)*
> - **Home cards are taller and share one format.** Each card has a title, then icon-led lines, then its one action on its own row at the bottom.
>   - *Your Manifesto* shows one line per layer ("2 Horizons", "1 Path", "3 Roots") and ends with **Open**.
>   - *Check-Ins* shows one line for each ready Check-In ("A Reflection Check-In is ready") and ends with **Begin**, which starts the first one listed.
> - **Solo Home tagline:** *"Tend to what matters today, and invite your partner when you're ready"*. Paired Manifestos keep *"Tend to what matters today"*.
> - **Activity sections share one name pattern and one colour.**
>   - The three sections are *Recent Activity* (Home, both kinds), *Manifesto Activity* (Manifesto page) and *Check-In Activity* (Check-Ins page).
>   - The Check-Ins section was previously called *Check-In History*, and the Home section *Recently*.
>   - All three use the landscape's pale green field, **#C7CD93** (palette `lime`).
> - **Data cards match.** *How we're growing* and the Harmony card share one soft sage background (#ECEBCC).
>   - The Harmony card is renamed **"Our Manifesto harmony"**.
> - **Prompts are framed as How and Why.**
>   - "What this means for {me | us}" becomes **"How {I'll | we'll} live it"**: the implication, or what it asks of you in practice.
>   - "Why it matters to {me | us}" keeps its label and is the rationale.
>   - Examples drop their quotation marks.
> - **Tutorial slides** each have one sentence and three statements. Every statement has an icon, in the same format as the sign-in screen.
> - **Whose is it?** In the node editor, the people are listed one per row as `[icon] Name (o)`, so the list can hold more than two people later. Together / Personal stays side by side.
> - **Author pill:** reads *"You're here: Together"* when Together is picked. It still reads *"You're here as {name}"* for a person.
> - **Dialogs open centred on the device**, no longer anchored to the bottom. They sit over a darkened backdrop with a subtle blur (4px).
> - **Settings → Rhythm** no longer shows "Changes affect future Check-Ins only". The rule itself is unchanged.

---

## How v1.5 relates to v1.4

v1.5 is a **delta**. v1.4, together with v1.3, v1.2, v1.1 and v1.0 by reference, remains the full specification. Where v1.5 speaks, it wins.

---

## Copy — changes (`config/locale/en.ts`)

| Key | Was | Now |
|---|---|---|
| `home.soloSubtitle` | Grow better together | Tend to what matters today, and invite your partner when you're ready |
| `home.ready` | A {level} is ready | A {level} Check-In is ready |
| `home.recently` | Recently | Recent Activity |
| `home.counts` | {h} · {p} · {r} | *(removed: one line per layer)* |
| `checkins.history.title` | Check-In History | Check-In Activity |
| `tree.harmony` | Manifesto Harmony | Our Manifesto harmony |
| `fields.statement.label` | What this means for {me \| us} | How {I'll \| we'll} live it |
| `fields.statement.helper` | What this looks like in everyday life, in your own words | What this asks of you day to day, in practice |
| `fields.rationale.helper` | The reason behind it | The reason behind it, in your own words |
| `activeAuthor.labelTogether` | *(new)* | You're here |
| `tutorial.slides.*.points.*` | *(new)* | Three statements per slide |
| `settings.futureOnlyNote`, `rhythm.futureOnlyNote` | Changes affect future Check-Ins only | *(removed)* |

## Data — changes

- `manifesto.overview` → `checkin.ready` is now the **list** of ready levels, in rhythm order. Before, it was the first ready level or null.

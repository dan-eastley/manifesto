# Manifesto — Build Instructions (v1.4)

> **Changelog v1.3 → v1.4** *(Icon and identity round — a delta over v1.3; everything not restated here is unchanged)*
> - **One icon pack: Lucide** (`lucide-react-native`). Every small icon and carat comes from it, in the landscape's dark green **#1A484D**. Plants and landscapes stay as SVG illustrations.
> - **Growth, prompt and option icons** replace the v1.3 placeholders.
> - **App mark:** Lucide *tree-deciduous* in white on a landscape gradient (olive #8D9757 → dark green #1A484D). It is used in the header, on the sign-in screen, and for every favicon and home-screen icon.
> - **Sign-in screen:** a single tagline, *"A private space to grow what matters — together."*, followed by three short statements about what Manifesto is, each with a carat.
> - **Tree connectors:** a plain vertical line, with no curve.

---

## How v1.4 relates to v1.3

v1.4 is a **delta**. v1.3 (with v1.2, v1.1 and v1.0 by reference) remains the full specification. Where v1.4 speaks, it wins.

---

## 9. Visual — changes

### 9.1 Icons — *replaces v1.3's placeholders and hand-drawn line icons*

The one map from a name to a glyph lives in `ui/components/icons.tsx`. Icons are always paired with text or an a11y label, and are hidden from assistive tech.

| Use | Lucide |
|---|---|
| Home tab | `house` |
| Manifesto tab | `tree-deciduous` |
| Check-Ins tab; Check-In rows in Recently / History | `circle-check` |
| Settings tab | `settings` |
| Manifesto Activity | `history` |
| Horizon / Path / Root | `sunrise` / `route` / `sprout` |
| Reflection / Retrospective / Seasonal | `leaf` / `calendar-days` / `trees` |
| Add, Edit | `plus`, `pencil` |
| Button / link arrow; Back | `arrow-right`; `chevron-left` |
| Expand / collapse; collapsed tree branch | `chevron-down` / `chevron-up`; `chevron-right` |
| Bullets | `leaf` |
| Check-In early | `calendar-clock` |
| Partner joined | `heart` |
| Help; Close | `circle-help`; `x` |
| Growth: Thriving / Growing / Sprouting / Wilting / Perishing | `flower-2` / `leaf` / `sprout` / `droplet-off` / `wind` |
| Talking-point cards | `message-circle-heart` |
| Orientation: Start / Join | `sparkles` / `user-plus` |
| Rhythm options | `calendar-range` |

Colour: **#1A484D** (palette `mossDeep`), stroke 1.8.

### 9.2 App mark

The mark is Lucide `tree-deciduous`, white, on a diagonal gradient from olive #8D9757 to dark green #1A484D. In the app it has rounded corners. The icon files are full-bleed squares; the phone applies its own mask, and the maskable icon keeps the tree inside the safe zone. The source art is `ui/svg/logo.svg`.

### 9.3 Sign-in screen

- The mark, then **Manifesto**, then the single tagline: *"A private space to grow what matters — together."*
- Three statements follow, each with a carat:
  - `sunrise` — *"Say what you're growing towards — as one team, and as yourselves."*
  - `sprout` — *"Tend it in small moments, with gentle daily, weekly and seasonal Check-Ins."*
  - `heart-handshake` — *"Talk kindly about what's thriving and what's drifting — no scorekeeping, no blame."*

### 9.4 Tree connectors

Each child sits behind a simple 2px sage vertical line, with no curve or gradient.

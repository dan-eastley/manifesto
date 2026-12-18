/**
 * Design tokens (§8; palette re-sampled from the landscape in Blueprint v1.3): one calm natural
 * palette. Charts and tables sit on the landscape's dark blue ("night") and, since v1.6, give
 * Together and each member a colour of their own (no hierarchy: order only). Warm cream canvas, cream cards, two landscape
 * greens for buttons, deep teal ink. Values live in config/palette.json (shared with JS callers).
 * Spacing and icon sizes work on an 8px grid; radii are 12 (cards) and 8 (controls).
 * Contrast: ink/muted on paper and surface meet WCAG AA; ink on both greens meets AA.
 * @type {import('tailwindcss').Config}
 */
const p = require("./config/palette.json");

module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./ui/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        paper: p.paper,
        surface: p.surface,
        ink: p.ink,
        muted: p.muted,
        line: p.line,
        moss: { DEFAULT: p.moss, deep: p.mossDeep },
        sage: { DEFAULT: p.sage, soft: p.sageSoft, deep: p.sageDeep },
        olive: p.olive,
        /** The pale green field in the landscape: activity sections (v1.5). */
        lime: p.lime,
        earth: { DEFAULT: p.earth, soft: p.earthSoft },
        /** Data cards (v1.6): the landscape's dark blue, with its own hairline and secondary text. */
        night: { DEFAULT: p.night, line: p.nightLine, muted: p.nightMuted },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      // A slightly smaller type scale; line heights sit on the 8px grid.
      fontSize: {
        xs: ["11px", "16px"],
        sm: ["13px", "16px"],
        base: ["15px", "24px"],
        lg: ["17px", "24px"],
        xl: ["20px", "24px"],
        "2xl": ["24px", "32px"],
        "3xl": ["28px", "32px"],
      },
      // v1.6 halved the corners: cards 12px, controls and rows inside them 8px.
      borderRadius: { xl: "8px", "2xl": "8px", "3xl": "12px" },
      // v1.6: a very faint, all-round lift so cards sit just off the canvas.
      boxShadow: { card: "0 0 0 1px rgba(13, 49, 60, 0.04), 0 1px 6px rgba(13, 49, 60, 0.06)" },
      maxWidth: { content: "640px" },
    },
  },
  plugins: [],
};

/**
 * Design tokens (§8, refreshed in Blueprint v1.2): one calm natural palette for everyone —
 * never a colour per person. Cool light-grey canvas, white rounded cards, soft sage accents,
 * near-black ink. Spacing, radii and icon sizes work on an 8px grid.
 * Contrast: ink/muted on paper and surface meet WCAG AA; ink on sage meets AA.
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./ui/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        paper: "#EEF0EC",
        surface: "#FFFFFF",
        ink: "#1E1F1C",
        muted: "#5D6058",
        line: "#E0E4DA",
        moss: { DEFAULT: "#4C6640", deep: "#33472B" },
        sage: { DEFAULT: "#C9D7AE", soft: "#E6EDDA", deep: "#7A9656" },
        olive: "#6E7148",
        earth: { DEFAULT: "#8A5A3C", soft: "#F3E7DC" },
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
      borderRadius: { xl: "16px", "2xl": "16px", "3xl": "24px" },
      maxWidth: { content: "640px" },
    },
  },
  plugins: [],
};

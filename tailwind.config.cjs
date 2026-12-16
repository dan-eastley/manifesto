/**
 * Design tokens (§8): one muted natural palette for everyone — never a colour per person.
 * Contrast: ink/muted on paper and paper on moss all meet WCAG AA.
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./ui/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        paper: "#F7F4EC",
        surface: "#FFFDF8",
        ink: "#2B2A24",
        muted: "#5E5B50",
        line: "#DDD6C6",
        moss: { DEFAULT: "#4F6B47", deep: "#3D5537" },
        sage: { DEFAULT: "#A9B89A", soft: "#E8EDDF" },
        olive: "#6E7148",
        earth: { DEFAULT: "#8A5A3C", soft: "#F3E7DC" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      maxWidth: { content: "640px" },
    },
  },
  plugins: [],
};

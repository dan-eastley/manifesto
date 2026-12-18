import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      { find: "@", replacement: fileURLToPath(new URL("./", import.meta.url)) },
      // Same as next.config.mjs: components render through react-native-web.
      { find: /^react-native$/, replacement: "react-native-web" },
    ],
    extensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".mjs", ".js", ".jsx", ".json"],
  },
  // Plain React JSX in tests: NativeWind's className → style mapping is a build concern, and the
  // component tests check behaviour and accessibility, not styling.
  oxc: { jsx: { runtime: "automatic", importSource: "react" } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // RN-ecosystem packages import "react-native": bundle them so the alias above applies.
    server: { deps: { inline: [/react-native/, /lucide/, /nativewind/] } },
  },
});

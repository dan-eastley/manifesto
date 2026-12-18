#!/usr/bin/env node
/**
 * Bundle budget: fails when a route's first-load JavaScript grows past its budget. Run
 * after `npm run build`.
 *
 * The figure is everything a first visit downloads: the page's chunks plus every layout
 * above it, gzipped. `next build`'s "First Load JS" leaves the layouts out, so it reads
 * lower than these numbers.
 *
 * Budgets sit a little above today's sizes, so a real regression fails CI while normal
 * drift doesn't. Raise one deliberately, in the same PR as the code that needs it.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const KB = 1024;
/** First-load JS per route, in kB. Anything not listed gets DEFAULT. */
const BUDGETS = {
  // The first thing a signed-out visitor loads.
  "/welcome/page": 280,
};
const DEFAULT = 290;
const SHARED = 110;

const dir = ".next";
const manifest = JSON.parse(readFileSync(join(dir, "app-build-manifest.json"), "utf8"));
const sizes = new Map();
const gz = (file) => {
  if (!sizes.has(file)) sizes.set(file, file.endsWith(".js") ? gzipSync(readFileSync(join(dir, file))).length : 0);
  return sizes.get(file);
};
const total = (files) => [...new Set(files)].reduce((sum, f) => sum + gz(f), 0);

/** "/(app)/home/page" → its layouts: "/layout", "/(app)/layout", "/(app)/home/layout". */
const layoutsOf = (route) => {
  const parts = route.split("/").slice(1, -1);
  return ["/layout", ...parts.map((_, i) => `/${parts.slice(0, i + 1).join("/")}/layout`)].flatMap((l) => manifest.pages[l] ?? []);
};

// Chunks every page loads (the runtime and the root layout).
const pages = Object.entries(manifest.pages).filter(([route]) => route.endsWith("/page"));
const shared = pages.map(([, files]) => new Set(files)).reduce((a, b) => new Set([...a].filter((f) => b.has(f))));
const sharedKb = total([...shared]) / KB;

const failures = [];
const rows = [["shared by all", sharedKb, SHARED]];
if (sharedKb > SHARED) failures.push(`shared chunks: ${sharedKb.toFixed(1)} kB > ${SHARED} kB`);

for (const [route, files] of pages) {
  const kb = total([...files, ...layoutsOf(route)]) / KB;
  const budget = BUDGETS[route] ?? DEFAULT;
  rows.push([route.replace(/\/page$/, "") || "/", kb, budget]);
  if (kb > budget) failures.push(`${route}: ${kb.toFixed(1)} kB > ${budget} kB`);
}

for (const [name, kb, budget] of rows)
  console.log(`${kb > budget ? "✗" : "✓"} ${name.padEnd(40)} ${kb.toFixed(1).padStart(6)} kB / ${budget} kB`);
if (failures.length) {
  console.error(`\nBundle budget exceeded:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}

/**
 * Component-test setup (jsdom). lucide-react-native pulls in react-native-svg's CommonJS build,
 * which `require`s react-native directly and can't run under Node — swap every glyph for an
 * empty stub. Icons are aria-hidden decoration, so tests lose nothing.
 */
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

vi.mock("lucide-react-native", async () => {
  // Stub exactly the glyphs ui/components/icons.tsx imports, so new icons need no edit here.
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(`${process.cwd()}/ui/components/icons.tsx`, "utf8");
  const list = /import \{([^}]+)\} from "lucide-react-native"/.exec(src)?.[1] ?? "";
  const names = list
    .split(",")
    .map((n) => n.trim())
    .filter((n) => n && !n.startsWith("type "));
  const Glyph = () => null;
  return Object.fromEntries(names.map((n) => [n, Glyph]));
});

// Screens and primitives navigate through next/navigation; tests assert on the router calls.
export const router = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/",
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

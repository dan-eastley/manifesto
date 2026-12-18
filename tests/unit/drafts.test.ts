import { describe, expect, it } from "vitest";
import { clearDrafts, draftKey } from "@/ui/lib/drafts";

/** A minimal in-memory Storage. */
function memory(entries: Record<string, string>) {
  const m = new Map(Object.entries(entries));
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => void m.delete(k),
    keys: () => [...m.keys()],
  };
}

describe("Check-In drafts (R18)", () => {
  it("keys drafts per Manifesto, level and voice", () => {
    expect(draftKey("m1", "seasonal", "together")).toBe("checkin:m1:seasonal:together");
  });

  it("sign out clears every Check-In draft and nothing else", () => {
    const s = memory({
      [draftKey("m1", "reflection", "member_one")]: "{}",
      [draftKey("m1", "seasonal", "together")]: "{}",
      "collapsible:manifesto-activity": "true",
      activeAuthor: "member_one",
    });
    clearDrafts(s);
    expect(s.keys().sort()).toEqual(["activeAuthor", "collapsible:manifesto-activity"]);
  });
});

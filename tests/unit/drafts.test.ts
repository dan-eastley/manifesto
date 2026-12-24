import { afterEach, describe, expect, it, vi } from "vitest";
import { clearDrafts, draftKey, isDraft, liveEntries, loadDraft, saveDraft } from "@/ui/lib/drafts";
import { getItem, readJson, removeItem, setItem } from "@/ui/lib/storage";

/** A minimal in-memory Storage. */
function memory(entries: Record<string, string> = {}) {
  const m = new Map(Object.entries(entries));
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    keys: () => [...m.keys()],
  };
}
const withStorage = (local: unknown) => vi.stubGlobal("window", { localStorage: local, sessionStorage: local });
afterEach(() => vi.unstubAllGlobals());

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
    withStorage(s);
    clearDrafts();
    expect(s.keys().sort()).toEqual(["activeAuthor", "collapsible:manifesto-activity"]);
  });

  it("round-trips a draft and ignores empty, malformed or stale-shaped ones", () => {
    const s = memory();
    withStorage(s);
    const key = draftKey("m1", "reflection", "member_one");
    const draft = { step: 2, entries: { n1: { growth: 1, answers: {} }, n2: { answers: { q: "a" } } } };
    expect(saveDraft(key, draft)).toBe(true);
    expect(loadDraft(key)).toEqual(draft);

    for (const bad of [
      "{not json",
      "null",
      "{}",
      '{"step":0}',
      '{"step":-1,"entries":{}}',
      '{"step":0,"entries":{"n":{"growth":9,"answers":{}}}}',
    ]) {
      s.setItem(key, bad);
      expect(loadDraft(key)).toBeNull();
    }
    s.setItem(key, '{"step":0,"entries":{}}');
    expect(loadDraft(key)).toBeNull(); // nothing to resume
    expect(isDraft({ step: 1, entries: { n: { answers: { q: 3 } } } })).toBe(false);
  });

  it("drops entries for items no longer in the Check-In (removed since the draft was saved)", () => {
    const draft = { step: 3, entries: { kept: { growth: 1, answers: {} }, gone: { growth: -1, answers: {} } } };
    expect(liveEntries(draft, ["kept", "other"])).toEqual({ kept: { growth: 1, answers: {} } });
  });
});

describe("storage never throws", () => {
  it("works without a window (server render)", () => {
    expect(getItem("k")).toBeNull();
    expect(setItem("k", "v")).toBe(false);
    expect(() => removeItem("k")).not.toThrow();
    expect(() => clearDrafts()).not.toThrow();
  });

  it("survives blocked storage (access throws) and a full quota (write throws)", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    expect(getItem("k")).toBeNull();
    expect(setItem("k", "v")).toBe(false);
    expect(() => clearDrafts()).not.toThrow();

    const full = {
      ...memory(),
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    withStorage(full);
    expect(setItem("k", "v")).toBe(false);
    expect(readJson("k", (v): v is string => typeof v === "string")).toBeNull();
  });
});

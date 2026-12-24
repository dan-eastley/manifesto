import { afterEach, describe, expect, it, vi } from "vitest";
import { isStaleDeployError, recoverFromStaleDeploy } from "@/ui/platform/staleDeploy";

function session() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}
afterEach(() => vi.unstubAllGlobals());

const chunk = Object.assign(new Error("Loading chunk 123 failed."), { name: "ChunkLoadError" });

describe("stale-deploy recovery", () => {
  it("recognises missing-chunk errors only", () => {
    expect(isStaleDeployError(chunk)).toBe(true);
    expect(isStaleDeployError(new TypeError("Failed to fetch dynamically imported module: /x.js"))).toBe(true);
    expect(isStaleDeployError(new Error("Cannot read properties of undefined"))).toBe(false);
    expect(isStaleDeployError("ChunkLoadError")).toBe(false);
  });

  it("reloads once per tab, never in a loop", () => {
    vi.stubGlobal("window", { sessionStorage: session() });
    const reload = vi.fn();
    expect(recoverFromStaleDeploy(chunk, reload)).toBe(true);
    expect(recoverFromStaleDeploy(chunk, reload)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("doesn't reload when it can't remember having tried (storage blocked)", () => {
    const reload = vi.fn();
    expect(recoverFromStaleDeploy(chunk, reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("leaves other errors to the boundary", () => {
    vi.stubGlobal("window", { sessionStorage: session() });
    const reload = vi.fn();
    expect(recoverFromStaleDeploy(new Error("boom"), reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});

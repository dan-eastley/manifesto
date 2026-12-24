/** The browser error sink (app/api/log): open to signed-out pages, but bounded and same-origin only. */
import { describe, expect, it, vi } from "vitest";
import { isSameOrigin } from "../../server/http";

vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: null }) }));
const logged = vi.hoisted(() => [] as unknown[]);
vi.mock("@/server/log", () => ({ log: (...args: unknown[]) => logged.push(args) }));

const { POST } = await import("../../app/api/log/route");

const entry = { kind: "error", message: "boom" };
const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("https://app.example/api/log", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers }),
  );

describe("isSameOrigin", () => {
  const req = (headers: Record<string, string>) => new Request("https://app.example/api/log", { method: "POST", headers });
  it("allows our own origin and requests without the headers", () => {
    expect(isSameOrigin(req({}))).toBe(true);
    expect(isSameOrigin(req({ "sec-fetch-site": "same-origin", origin: "https://app.example" }))).toBe(true);
  });
  it("refuses other sites", () => {
    expect(isSameOrigin(req({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(req({ origin: "https://evil.example" }))).toBe(false);
    expect(isSameOrigin(req({ origin: "not a url" }))).toBe(false);
  });
});

describe("POST /api/log", () => {
  it("logs valid entries", async () => {
    logged.length = 0;
    expect((await post({ entries: [entry] })).status).toBe(204);
    expect(logged).toHaveLength(1);
  });
  it("refuses cross-site posts, oversize and malformed bodies", async () => {
    logged.length = 0;
    expect((await post({ entries: [entry] }, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await post("x".repeat(40_000))).status).toBe(413);
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ entries: [] })).status).toBe(400);
    expect((await post({ entries: Array(11).fill(entry) })).status).toBe(400);
    expect(logged).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";
import { isLocalDatabase } from "@/db/client";

describe("database driver choice", () => {
  it("uses node-postgres only for a database on this machine", () => {
    expect(isLocalDatabase("postgres://postgres:postgres@127.0.0.1:54329/postgres")).toBe(true);
    expect(isLocalDatabase("postgres://u:p@localhost:5432/db")).toBe(true);
    expect(isLocalDatabase("postgres://u:p@[::1]:5432/db")).toBe(true);
  });

  it("keeps Neon for every hosted URL (production is never switched)", () => {
    expect(isLocalDatabase("postgres://u:p@ep-cool-name-123456-pooler.eu-west-2.aws.neon.tech/neondb?sslmode=require")).toBe(false);
    expect(isLocalDatabase("postgres://u:p@localhost.evil.example/db")).toBe(false);
    expect(isLocalDatabase("not a url")).toBe(false);
  });
});

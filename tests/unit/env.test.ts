import { describe, expect, it } from "vitest";
import { envProblems } from "@/config/env";

const base = { DATABASE_URL: "postgres://u:p@db.example/x", CLERK_SECRET_KEY: "sk", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk" };
const pusher = { PUSHER_APP_ID: "1", PUSHER_KEY: "k", PUSHER_SECRET: "s", PUSHER_CLUSTER: "eu" };

describe("startup environment check", () => {
  it("is quiet when complete, with or without realtime", () => {
    expect(envProblems(base)).toEqual({ errors: [], warnings: [] });
    expect(envProblems({ ...base, ...pusher })).toEqual({ errors: [], warnings: [] });
  });

  it("names missing or invalid required variables, never their values", () => {
    const { errors } = envProblems({ DATABASE_URL: "not-a-url" });
    expect(errors.sort()).toEqual(["CLERK_SECRET_KEY", "DATABASE_URL", "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"]);
    expect(JSON.stringify(errors)).not.toContain("not-a-url");
  });

  it("warns when realtime is half-configured (it silently falls back otherwise)", () => {
    const { warnings } = envProblems({ ...base, PUSHER_APP_ID: "1", PUSHER_KEY: "k" });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("PUSHER_SECRET, PUSHER_CLUSTER");
  });
});

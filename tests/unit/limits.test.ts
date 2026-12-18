/** The zod-free client checks (config/limits) must agree with the server's schemas. */
import { describe, expect, test } from "vitest";
import { LIMITS, checkDisplayName, checkManifestoName, normaliseInviteCode } from "@/config/limits";
import { displayNameSchema, inviteCodeSchema, manifestoNameSchema } from "@/config/validation";

const samples = (max: number) => ["", " ", "a", "  Sam  ", "x".repeat(max), `  ${"x".repeat(max)}  `, "x".repeat(max + 1), "\tTabbed\n"];

describe.each([
  ["display name", checkDisplayName, displayNameSchema, LIMITS.displayName],
  ["manifesto name", checkManifestoName, manifestoNameSchema, LIMITS.manifestoName],
] as const)("%s", (_, check, schema, max) => {
  test.each(samples(max))("agrees with the server on %j", (input) => {
    const client = check(input);
    const server = schema.safeParse(input);
    expect(client.success).toBe(server.success);
    if (client.success && server.success) expect(client.data).toBe(server.data);
  });
});

test("invite codes normalise the same way on both sides", () => {
  for (const code of ["ab12-cd34", " AB12 CD34 ", "ab!@#12"]) {
    expect(normaliseInviteCode(code)).toBe(inviteCodeSchema.parse(code));
  }
});

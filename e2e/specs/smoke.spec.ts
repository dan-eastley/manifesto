/**
 * Post-deploy smoke (layer 5): safe against production — read-only, no sign-in, no data.
 * Run with PLAYWRIGHT_BASE_URL=<deployment> npm run test:smoke.
 */
import { bypassHeaders, expect, t, test, ui } from "../app";

test.describe("Smoke", { tag: "@smoke" }, () => {
  test("the Welcome screen renders and Clerk is ready", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await page.waitForURL("**/welcome");
    await expect(ui(page).heading(t("welcome.title"))).toBeVisible();
    await expect(ui(page).field(t("welcome.emailLabel"))).toBeVisible();
    // Continue enables once Clerk has loaded (a bad key or blocked Clerk keeps it disabled).
    await expect(ui(page).button(t("welcome.continue"))).not.toHaveAttribute("aria-disabled", "true");
    expect(errors).toEqual([]);
  });

  test("signed-out pages send you to Welcome", async ({ page }) => {
    for (const path of ["/home", "/manifesto", "/checkins", "/activity", "/settings"]) {
      await page.goto(path);
      await page.waitForURL("**/welcome");
    }
  });

  test("the API refuses signed-out calls without leaking detail", async ({ request }) => {
    const res = await request.get("/api/trpc/manifesto.tree", { headers: bypassHeaders });
    expect(res.status()).toBe(401);
    const body = await res.text();
    expect(body).not.toMatch(/at \w+ \(|node_modules|DATABASE_URL|postgres:\/\//);
  });

  test("security headers are set", async ({ request }) => {
    const res = await request.get("/welcome", { headers: bypassHeaders });
    expect(res.status()).toBe(200);
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  });
});

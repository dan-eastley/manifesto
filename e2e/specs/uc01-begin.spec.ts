import { TEST_CODE, testEmail } from "../clerk";
import { APP_ALERT, clerkToken, CODE_PATTERN, expect, newPage, signInWithEmail, t, test, ui } from "../app";

test.describe("UC-01 Begin a shared manifesto", { tag: "@UC-01" }, () => {
  test("signs up through the Welcome screen, names first, starts solo", async ({ page }) => {
    const u = ui(page);
    await clerkToken(page);

    // Signed out → Welcome.
    await page.goto("/home");
    await page.waitForURL("**/welcome");

    // Email → code → verified (new address, so this is a sign-up).
    await u.field(t("welcome.emailLabel")).fill(testEmail("uc01"));
    await u.button(t("welcome.continue")).click();
    await expect(u.heading(t("welcome.checkEmail"))).toBeVisible();
    await u.field(t("welcome.codeLabel")).fill(TEST_CODE);
    await u.button(t("welcome.verify")).click();
    await page.waitForURL("**/onboarding");

    // Name comes first, and is required.
    await expect(u.heading(t("onboarding.helloTitle"))).toBeVisible();
    await u.button(t("common.continue")).click();
    await expect(page.locator(APP_ALERT)).toHaveText(t("onboarding.displayNameRequired"));
    await u.field(t("onboarding.displayNamePrompt")).fill("Sam");
    await u.button(t("common.continue")).click();

    // Start, with a chosen Rhythm.
    await u.radio(t("onboarding.start")).click();
    await u.button(t("common.continue")).click();
    await u.field(t("onboarding.nameIt")).fill("Our Garden");
    await u.radio("Active").click();
    await u.button(t("onboarding.create")).click();

    // Invite card is offered; going solo is fine.
    await expect(u.title(t("onboarding.inviteNow"))).toBeVisible();
    await expect(page.getByText(CODE_PATTERN).first()).toBeVisible();
    await u.button(t("common.continue")).click();
    await page.waitForURL("**/home");

    // Solo home: no author selector, no creator/admin language.
    await expect(u.heading(t("home.welcome"))).toBeVisible();
    await expect(page.getByRole("button", { name: /^Change who's here/ })).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\b(admin|creator|owner)\b/i);

    // Rhythm persisted.
    await u.tab("settings").click();
    await expect(u.radio("Active")).toHaveAttribute("aria-checked", "true");
  });

  test("an existing user signs straight back in", async ({ page, browser, baseURL }) => {
    const email = testEmail("uc01back");
    await signInWithEmail(page, email);
    await expect(page).toHaveURL(/\/onboarding$/);

    // Fresh browser, same address → this time it's a sign-in, not a sign-up.
    const other = await newPage(browser, baseURL);
    await signInWithEmail(other, email);
    await expect(other).toHaveURL(/\/onboarding$/);
    await other.context().close();
  });

  test("a wrong code is refused calmly", async ({ page }) => {
    const u = ui(page);
    await clerkToken(page);
    await page.goto("/welcome");
    await u.field(t("welcome.emailLabel")).fill(testEmail("uc01bad"));
    await u.button(t("welcome.continue")).click();
    await u.field(t("welcome.codeLabel")).fill("000000");
    await u.button(t("welcome.verify")).click();
    await expect(page.locator(APP_ALERT).first()).toBeVisible();
    await expect(page).toHaveURL(/\/welcome/);
  });
});

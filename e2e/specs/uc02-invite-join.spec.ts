import { expect, signInFresh, startManifesto, t, test, ui } from "../app";

test.describe("UC-02 Invite & join", { tag: "@UC-02" }, () => {
  test("partner joins with the code; both see each other; the code is single-use", async ({ browser }) => {
    const a = await (await browser.newContext()).newPage();
    const b = await (await browser.newContext()).newPage();
    const c = await (await browser.newContext()).newPage();

    await signInFresh(a, "uc02a");
    const code = await startManifesto(a, "Sam", { manifesto: "Our Garden" });

    // Typed loosely (lower case, no dash) — still accepted, and the confirm names who/what.
    await signInFresh(b, "uc02b");
    const ub = ui(b);
    await ub.field(t("onboarding.displayNamePrompt")).fill("Jo");
    await ub.button(t("common.continue")).click();
    await ub.radio(t("onboarding.join")).click();
    await ub.button(t("common.continue")).click();
    await ub.field(t("onboarding.enterCode")).fill(code.replace("-", "").toLowerCase());
    await ub.button(t("onboarding.joinCta")).click();
    await expect(b.getByText(t("onboarding.confirmBody", { manifesto: "Our Garden", partner: "Sam" }))).toBeVisible();
    await ub.button(t("onboarding.confirmCta")).click();
    await b.waitForURL("**/home");

    // Paired: the author selector appears for both, and A's story shows the join.
    await expect(b.getByRole("button", { name: t("activeAuthor.switchA11y", { name: "Jo" }) })).toBeVisible();
    await a.reload();
    await expect(a.getByRole("button", { name: t("activeAuthor.switchA11y", { name: "Sam" }) })).toBeVisible();
    await ui(a).tab("activity").click();
    await expect(a.getByText(t("trace.joined", { who: "Jo" }))).toBeVisible();

    // The used code is refused for anyone else.
    await signInFresh(c, "uc02c");
    const uc = ui(c);
    await uc.field(t("onboarding.displayNamePrompt")).fill("Alex");
    await uc.button(t("common.continue")).click();
    await uc.radio(t("onboarding.join")).click();
    await uc.button(t("common.continue")).click();
    await uc.field(t("onboarding.enterCode")).fill(code);
    await uc.button(t("onboarding.joinCta")).click();
    await expect(uc.heading(t("onboarding.joinTitle"))).toBeVisible();
    await expect(c.getByRole("alert")).toBeVisible();

    for (const p of [a, b, c]) await p.context().close();
  });

  test("a malformed code is caught before asking the server", async ({ page }) => {
    await signInFresh(page, "uc02bad");
    const u = ui(page);
    await u.field(t("onboarding.displayNamePrompt")).fill("Alex");
    await u.button(t("common.continue")).click();
    await u.radio(t("onboarding.join")).click();
    await u.button(t("common.continue")).click();
    await u.field(t("onboarding.enterCode")).fill("ABC");
    await u.button(t("onboarding.joinCta")).click();
    await expect(page.getByRole("alert")).toHaveText(t("onboarding.invalidCode"));
  });

  test("a new code replaces the old one", async ({ page }) => {
    await signInFresh(page, "uc02regen");
    const code = await startManifesto(page, "Sam");
    await ui(page).tab("settings").click();
    await page.getByRole("button", { name: t("settings.invite") }).click();
    await ui(page).button(t("invite.newCode")).click();
    await expect(page.getByText(t("invite.newCodeDone"))).toBeVisible();
    await expect(page.getByText(code, { exact: true })).toHaveCount(0);
  });
});

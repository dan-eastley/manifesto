/**
 * Automated accessibility audit (axe-core) of every main screen. Fails on serious or
 * critical WCAG 2.1 A/AA violations; minor/moderate ones are left to manual review.
 * Creates a user, so it runs locally / in CI only — never against a deployment.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { addNode, beginCheckin, clerkToken, expect, plantChain, signInWithEmail, startManifesto, t, test, ui } from "../app";
import { testEmail } from "../clerk";

async function audit(page: Page, screen: string) {
  // Wait for data (no loading skeletons) and entrance transitions, so axe sees the finished
  // screen. Not "networkidle": auth keeps a connection open, so it never settles.
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
  await page.waitForTimeout(400);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const blocking = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const report = blocking.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(" ")).join("\n  ")}`);
  expect(report, `${screen} has accessibility violations`).toEqual([]);
}

test.describe("Accessibility", { tag: "@a11y" }, () => {
  test("the welcome screen passes axe", async ({ page }) => {
    await clerkToken(page);
    await page.goto("/welcome");
    await expect(ui(page).field(t("welcome.emailLabel"))).toBeVisible();
    await audit(page, "Welcome");
  });

  test("every signed-in screen passes axe", async ({ page }) => {
    await signInWithEmail(page, testEmail("a11y"));
    await startManifesto(page, "Sam", { manifesto: "Our Garden" });
    await audit(page, "Home");

    const { horizon } = await plantChain(page, { horizon: "Adventure", path: "Travel more", root: "No flights" });
    await ui(page).tab("manifesto").click();
    await page.waitForURL(/\/manifesto$/);
    await audit(page, "Manifesto");

    await page.goto(`/manifesto/node/${horizon}`);
    await expect(ui(page).heading("Adventure")).toBeVisible();
    await audit(page, "Node detail");

    await page.goto("/manifesto/new?type=strategy");
    await expect(ui(page).field(t("fields.name.label"))).toBeVisible();
    await audit(page, "Node editor");

    await page.goto("/checkins");
    await audit(page, "Check-ins");
    await beginCheckin(page, "reflection");
    await audit(page, "Check-in flow");

    await page.goto("/settings");
    await audit(page, "Settings");
    await page.goto("/settings/invite");
    await audit(page, "Invite");

    // The unsaved-changes guard sheet is a dialog; audit it open.
    const id = await addNode(page, { name: "Calm mornings" });
    await page.goto(`/manifesto/node/${id}/edit`);
    await ui(page).field(t("fields.name.label")).fill("Calmer mornings");
    await ui(page).button(t("editor.cancel")).click();
    await expect(page.getByRole("dialog", { name: t("editor.leaveTitle") })).toBeVisible();
    await audit(page, "Leave sheet");
  });
});

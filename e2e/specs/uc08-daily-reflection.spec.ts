import { addNode, beginCheckin, expect, growth, openActivity, plantChain, t, test, ui } from "../app";

test.describe("UC-08 Daily Reflection", { tag: "@UC-08" }, () => {
  test("one tap per Root, auto-advance, Finish, then the summary", async ({ solo }) => {
    const u = ui(solo);
    const { path } = await plantChain(solo, { horizon: "Calm Home", path: "Evenings", root: "Phones Away" });
    await addNode(solo, { type: "guardrail", name: "Walk After Dinner", parentId: path });

    await beginCheckin(solo, "reflection");
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 1, total: 2 }))).toBeVisible();
    await expect(solo.getByText(t("checkins.howFeeling"))).toBeVisible();
    await growth(solo, "growing").first().click();

    // Auto-advances to the second Root.
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 2, total: 2 }))).toBeVisible();
    await growth(solo, "thriving").first().click();
    await u.button(t("checkins.finish")).click();

    // Summary of prompts.
    await expect(u.heading(t("prompts.title"))).toBeVisible();
    await u.button(t("checkins.done")).click();
    await solo.waitForURL("**/checkins");

    // Traced, and the Reflection is no longer "ready".
    await expect(solo.getByText(t("checkins.readyNow", { level: "Reflection" }))).toHaveCount(0);
    await openActivity(solo);
    await expect(solo.getByText(t("trace.checked_in", { who: "You", level: "Reflection" }))).toBeVisible();
  });

  test("Finish is unavailable until something is answered", async ({ solo }) => {
    await plantChain(solo, { horizon: "H", path: "P", root: "Only Root" });
    await beginCheckin(solo, "reflection");
    await expect(ui(solo).button(t("checkins.finish"))).toHaveAttribute("aria-disabled", "true");
  });

  test("leaving midway offers save & finish later, then resume", async ({ solo }) => {
    const u = ui(solo);
    const { path } = await plantChain(solo, { horizon: "H", path: "P", root: "First" });
    await addNode(solo, { type: "guardrail", name: "Second", parentId: path });
    await beginCheckin(solo, "reflection");
    await growth(solo, "sprouting").first().click();
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 2, total: 2 }))).toBeVisible();

    await u.button(t("checkins.close")).click();
    await expect(solo.getByRole("dialog", { name: t("checkins.leaveTitle") })).toBeVisible();
    await u.button(t("checkins.leaveSave")).click();
    await solo.waitForURL("**/checkins");

    await beginCheckin(solo, "reflection");
    await expect(solo.getByText(t("checkins.resumeTitle"))).toBeVisible();
    await u.button(t("checkins.resume")).click();
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 2, total: 2 }))).toBeVisible();
  });
});

import { addNode, beginCheckin, expect, growth, openActivity, plantChain, t, test, ui } from "../app";

test.describe("UC-22 Mis-tap", { tag: "@UC-22" }, () => {
  test("Undo last tap clears it and goes back; Back one revisits", async ({ solo }) => {
    const u = ui(solo);
    const { path } = await plantChain(solo, { horizon: "H", path: "P", root: "First Root" });
    await addNode(solo, { type: "guardrail", name: "Second Root", parentId: path });

    await beginCheckin(solo, "reflection");
    await growth(solo, "perishing").first().click(); // oops
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 2, total: 2 }))).toBeVisible();

    await u.button(t("checkins.undo")).click();
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 1, total: 2 }))).toBeVisible();
    await expect(growth(solo, "perishing").first()).toHaveAttribute("aria-checked", "false");

    await growth(solo, "growing").first().click();
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 2, total: 2 }))).toBeVisible();
    await u.button(t("checkins.backOne")).click();
    await expect(solo.getByText(t("checkins.progress", { term: t("terms.root"), current: 1, total: 2 }))).toBeVisible();
    await expect(growth(solo, "growing").first()).toHaveAttribute("aria-checked", "true");
  });

  test("nothing is saved for an abandoned check-in", async ({ solo }) => {
    const u = ui(solo);
    await plantChain(solo, { horizon: "H", path: "P", root: "Only Root" });
    await beginCheckin(solo, "reflection");
    await growth(solo, "wilting").first().click();
    await u.button(t("checkins.close")).click();
    await u.button(t("checkins.leaveDiscard")).click();
    await openActivity(solo);
    await expect(solo.getByText(t("trace.checked_in", { who: "You", level: "Reflection" }))).toHaveCount(0);
  });
});

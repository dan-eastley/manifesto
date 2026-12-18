import { addNode, expect, openActivity, t, test, ui } from "../app";

test.describe("UC-20 Nothing set up", { tag: "@UC-20" }, () => {
  test("warm empty states, and no Reflection until there are Roots", async ({ solo }) => {
    const u = ui(solo);
    await expect(u.heading(t("home.firstRunTitle"))).toBeVisible();
    await expect(u.link(t("home.firstHorizon"))).toBeVisible();
    // Solo: no "You're here" menu, so the header pill is Sign out itself (v1.8).
    await expect(solo.getByRole("button", { name: t("settings.signOut") })).toBeVisible();

    await u.tab("manifesto").click();
    await expect(u.link(t("empty.treeCta"))).toBeVisible();

    await u.tab("checkins").click();
    await expect(solo.getByText(t("empty.checkins"))).toBeVisible();

    // A Horizon alone unlocks the Seasonal, not the Reflection.
    await addNode(solo, { name: "Just a Horizon" });
    await u.tab("checkins").click();
    await expect(solo.getByText(t("checkins.levelDesc.seasonal"))).toBeVisible();
    await expect(solo.getByText(t("checkins.levelDesc.reflection"))).toHaveCount(0);

    await openActivity(solo);
    await expect(solo.getByText(t("empty.activity"))).toHaveCount(0);
  });
});

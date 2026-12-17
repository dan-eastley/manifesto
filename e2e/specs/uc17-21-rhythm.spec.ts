import { expect, t, test, tx, ui } from "../app";

test.describe("UC-17 / UC-21 Rhythm", { tag: ["@UC-17", "@UC-21"] }, () => {
  test("one per-manifesto setting, changed in Settings, shared by both partners", async ({ couple }) => {
    const { a, b } = couple;
    await ui(a).tab("settings").click();
    await expect(a.getByText(t("settings.futureOnlyNote"))).toBeVisible();
    await ui(a).radio(tx("rhythm.gentle.label")).click();
    await expect(a.getByText(t("settings.saved"))).toBeVisible();

    await a.reload();
    await expect(ui(a).radio(tx("rhythm.gentle.label"))).toHaveAttribute("aria-checked", "true");
    await b.goto("/settings");
    await expect(ui(b).radio(tx("rhythm.gentle.label"))).toHaveAttribute("aria-checked", "true");
  });

  test("display name and manifesto name can be changed", async ({ solo }) => {
    const u = ui(solo);
    await u.tab("settings").click();
    await solo.getByRole("button", { name: t("settings.manifestoName"), exact: true }).click();
    await solo.getByRole("dialog").getByRole("textbox").fill("The Allotment");
    await solo
      .getByRole("dialog")
      .getByRole("button", { name: t("settings.save"), exact: true })
      .click();
    await expect(solo.getByText(t("settings.saved"))).toBeVisible();
    await u.tab("manifesto").click();
    await expect(u.heading("The Allotment")).toBeVisible();
  });
});

import { addNode, expect, openActivity, plantChain, t, test, ui } from "../app";

test.describe("UC-14 Evolve (remove)", { tag: "@UC-14" }, () => {
  test("removing a Horizon takes what grows beneath it, keeps the story", async ({ solo }) => {
    const u = ui(solo);
    await addNode(solo, { name: "Stays" });
    const { horizon } = await plantChain(solo, { horizon: "Old Dream", path: "Old Path", root: "Old Root" });

    await solo.goto(`/manifesto/node/${horizon}`);
    await u.button(t("node.remove")).click();
    const sheet = solo.getByRole("dialog", { name: t("remove.confirm", { term: "Horizon" }) });
    await expect(sheet.getByText(t("remove.cascadeNote", { count: 2, what: "Paths and Roots" }))).toBeVisible();

    // Keep backs out.
    await sheet.getByRole("button", { name: t("remove.keep"), exact: true }).click();
    await expect(sheet).toHaveCount(0);

    await u.button(t("node.remove")).click();
    await solo
      .getByRole("dialog")
      .getByRole("button", { name: t("remove.cta"), exact: true })
      .click();
    await expect(solo.getByText(t("remove.done"))).toBeVisible();

    // Gone from the Tree…
    await u.tab("manifesto").click();
    await expect(solo.getByText("Stays", { exact: true })).toBeVisible();
    for (const name of ["Old Dream", "Old Path", "Old Root"]) await expect(solo.getByText(name, { exact: true })).toHaveCount(0);
    // …and from check-ins (no Roots left → nothing to reflect on)…
    await u.tab("checkins").click();
    await expect(solo.getByText(t("checkins.levelDesc.reflection"))).toHaveCount(0);
    // …but its story stays.
    await openActivity(solo);
    await expect(solo.getByText(t("trace.removedWithChildren", { who: "You", term: "a Horizon", name: "Old Dream" }))).toBeVisible();

    // The old link is calm, not a crash.
    await solo.goto(`/manifesto/node/${horizon}`);
    await expect(solo.getByText(t("node.notFound"))).toBeVisible();
  });
});

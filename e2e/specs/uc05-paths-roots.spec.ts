import { addNode, expect, t, test, ui } from "../app";

test.describe("UC-05 Paths & Roots", { tag: "@UC-05" }, () => {
  test("Horizon → Path → Root, added in context, with each layer's own unit", async ({ solo }) => {
    const u = ui(solo);
    await addNode(solo, { name: "Healthy Home" });

    // From the Horizon's detail: "+ add a Path" (unit months).
    await u.button(t("node.addChild.strategy")).click();
    await expect(u.heading(t("editor.newTitle", { term: "Path" }))).toBeVisible();
    await u.button(t("editor.addDetail")).click();
    await expect(solo.getByText("months", { exact: true })).toBeVisible();
    await u.field(t("fields.name.label")).fill("Cook Together");
    await u.button(t("editor.save")).click();
    await expect(u.heading("Cook Together")).toBeVisible();

    // From the Path: "+ add a Root" (unit days).
    await u.button(t("node.addChild.principle")).click();
    await expect(u.heading(t("editor.newTitle", { term: "Root" }))).toBeVisible();
    await u.field(t("fields.name.label")).fill("Phones Away at Dinner");
    await u.button(t("editor.save")).click();
    await expect(u.heading("Phones Away at Dinner")).toBeVisible();
    await expect(u.button(t("node.addChild.principle"))).toHaveCount(0); // Roots have no children

    // The Tree nests them, and collapses/expands.
    await u.tab("manifesto").click();
    for (const name of ["Healthy Home", "Cook Together", "Phones Away at Dinner"]) await expect(solo.getByText(name)).toBeVisible();
    await solo.getByRole("button", { name: t("tree.collapseA11y", { name: "Healthy Home" }) }).click();
    await expect(solo.getByText("Cook Together")).toHaveCount(0);
    await solo.getByRole("button", { name: t("tree.expandA11y", { name: "Healthy Home" }) }).click();
    await expect(solo.getByText("Cook Together")).toBeVisible();
  });

  test("the Tree's + adds under the right parent", async ({ solo }) => {
    const u = ui(solo);
    await addNode(solo, { name: "Adventure" });
    await u.tab("manifesto").click();
    await solo.getByRole("button", { name: t("tree.addPathHere") }).click();
    const sheet = solo.getByRole("dialog", { name: t("tree.addToTitle", { parent: "Adventure" }) });
    await sheet.getByRole("button", { name: t("common.continue"), exact: true }).click();
    await expect(u.heading(t("editor.newTitle", { term: "Path" }))).toBeVisible();
    await u.field(t("fields.name.label")).fill("Monthly Day Trip");
    await u.button(t("editor.save")).click();
    await u.button(`‹ ${t("node.back")}`).click();
    await u.tab("manifesto").click();
    await expect(solo.getByText("Monthly Day Trip")).toBeVisible();
  });
});

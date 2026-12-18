import { addNode, expect, t, test, ui } from "../app";

test.describe("UC-05 Paths & Roots", { tag: "@UC-05" }, () => {
  test("Horizon → Path → Root, added in context, with each layer's own unit", async ({ solo }) => {
    const u = ui(solo);
    await addNode(solo, { name: "Healthy Home" });

    // From the Horizon's detail: "+ add a Path" (unit months).
    await u.link(t("node.addChild.strategy")).click();
    await expect(u.heading(t("editor.newTitle", { term: "Path" }))).toBeVisible();
    await u.button(t("editor.addDetail")).click();
    await expect(solo.getByRole("slider", { name: t("fields.horizonValue.label.principle") })).toHaveAttribute(
      "aria-valuetext",
      /\d+ months?$/,
    );
    await u.field(t("fields.name.label")).fill("Cook Together");
    await u.button(t("editor.save")).click();
    await expect(u.heading("Cook Together")).toBeVisible();

    // From the Path: "+ add a Root" (unit days).
    await u.link(t("node.addChild.principle")).click();
    await expect(u.heading(t("editor.newTitle", { term: "Root" }))).toBeVisible();
    await u.field(t("fields.name.label")).fill("Phones Away at Dinner");
    await u.button(t("editor.save")).click();
    await expect(u.heading("Phones Away at Dinner")).toBeVisible();
    await expect(u.link(t("node.addChild.principle"))).toHaveCount(0); // Roots have no children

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
    // Straight to the editor — no "what would you like to add?" step.
    await u.link(t("tree.addPathA11y", { parent: "Adventure" })).click();
    await expect(u.heading(t("editor.newTitle", { term: "Path" }))).toBeVisible();
    await expect(solo.getByRole("link", { name: t("editor.parentCrumb", { term: "Horizon", name: "Adventure" }) })).toBeVisible();
    await u.field(t("fields.name.label")).fill("Monthly Day Trip");
    await u.button(t("editor.save")).click();
    await expect(u.heading("Monthly Day Trip")).toBeVisible();
    await u.button(t("node.back")).click();
    await u.tab("manifesto").click();
    await expect(solo.getByText("Monthly Day Trip")).toBeVisible();
  });

  test("the top Add starts a Horizon; Save & add another stays for the next", async ({ solo }) => {
    const u = ui(solo);
    await addNode(solo, { name: "Adventure" });
    await u.tab("manifesto").click();
    await u.link(t("tree.addHorizonA11y")).click();
    await expect(u.heading(t("editor.newTitle", { term: "Horizon" }))).toBeVisible();
    await u.field(t("fields.name.label")).fill("Rest Well");
    await u.button(t("editor.saveAndAnother")).click();
    // Cleared and ready for another, still on the editor.
    await expect(u.field(t("fields.name.label"))).toHaveValue("");
    await expect(solo).toHaveURL(/\/manifesto\/new/);
    await u.field(t("fields.name.label")).fill("Eat Well");
    await u.button(t("editor.save")).click();
    await expect(u.heading("Eat Well")).toBeVisible();
    await u.tab("manifesto").click();
    for (const n of ["Adventure", "Rest Well", "Eat Well"]) await expect(solo.getByText(n, { exact: true })).toBeVisible();
  });
});

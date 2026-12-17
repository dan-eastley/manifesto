import { addNode, expect, openActivity, t, test, ui } from "../app";

test.describe("UC-07 Who changed what", { tag: "@UC-07" }, () => {
  test("add, edit and remove are all in the story — even after removal", async ({ solo }) => {
    const u = ui(solo);
    await addNode(solo, { name: "Keep Learning" }); // so Home isn't empty afterwards
    await addNode(solo, { name: "Travel More" });
    await u.button(t("node.edit")).click();
    await u.field(t("fields.name.label")).fill("Travel More Often");
    await u.button(t("editor.save")).click();
    await expect(u.heading("Travel More Often")).toBeVisible();

    await u.button(t("node.remove")).click();
    await solo
      .getByRole("dialog")
      .getByRole("button", { name: t("remove.cta"), exact: true })
      .click();
    await expect(solo.getByText(t("remove.done"))).toBeVisible();

    await openActivity(solo);
    await expect(solo.getByText(t("trace.created", { who: "You", term: "a Horizon", name: "Travel More" }))).toBeVisible();
    await expect(solo.getByText(t("trace.updated", { who: "You", term: "a Horizon", name: "Travel More Often" }))).toBeVisible();
    await expect(solo.getByText(t("trace.removed", { who: "You", term: "a Horizon", name: "Travel More Often" }))).toBeVisible();

    // Home's "Recently" mirrors it.
    await u.tab("home").click();
    await expect(solo.getByText(t("trace.removed", { who: "You", term: "a Horizon", name: "Travel More Often" }))).toBeVisible();
  });
});

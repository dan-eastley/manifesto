import { addNode, expect, t, test, ui } from "../app";

test.describe("UC-15 Health of the whole", { tag: "@UC-15" }, () => {
  test("Together / Personal filter and the balance count", async ({ couple }) => {
    const { a, names } = couple;
    const u = ui(a);
    await addNode(a, { name: "Shared Dream" });
    await addNode(a, { name: "Sam's Goal", personal: true, owner: names.a });
    await addNode(a, { name: "Jo's Goal", personal: true, owner: names.b });

    await u.tab("manifesto").click();
    await expect(a.getByText(t("tree.balance", { together: 1, personal: 2 }))).toBeVisible();

    await u.radio(t("tree.filter.together")).click();
    await expect(a.getByText("Shared Dream")).toBeVisible();
    await expect(a.getByText("Sam's Goal")).toHaveCount(0);

    await u.radio(t("tree.filter.personal")).click();
    await expect(a.getByText("Sam's Goal")).toBeVisible();
    await expect(a.getByText("Jo's Goal")).toBeVisible();
    await expect(a.getByText("Shared Dream")).toHaveCount(0);

    await u.radio(t("tree.filter.all")).click();
    for (const n of ["Shared Dream", "Sam's Goal", "Jo's Goal"]) await expect(a.getByText(n)).toBeVisible();
  });

  test("Home counts every layer", async ({ solo }) => {
    await addNode(solo, { name: "One" });
    await ui(solo).tab("home").click();
    await expect(solo.getByText("1 Horizons · 0 Paths · 0 Roots")).toBeVisible();
  });
});

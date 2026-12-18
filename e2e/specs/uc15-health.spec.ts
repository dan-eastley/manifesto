import { addNode, expect, t, test, tx, ui } from "../app";

test.describe("UC-15 Health of the whole", { tag: "@UC-15" }, () => {
  test("Together / Personal filter and Manifesto Harmony", async ({ couple }) => {
    const { a, names } = couple;
    const u = ui(a);
    await addNode(a, { name: "Shared Dream" });
    await addNode(a, { name: "Sam's Goal", personal: true, owner: names.a });
    await addNode(a, { name: "Jo's Goal", personal: true, owner: names.b });

    await u.tab("manifesto").click();
    const harmony = a.getByRole("table", { name: t("tree.harmony") });
    await expect(harmony).toBeVisible();
    for (const [count, owner] of [
      [1, t("tree.harmonyTogether")],
      [1, tx("ownership.personalOf", { name: names.a })],
      [1, tx("ownership.personalOf", { name: names.b })],
    ] as const)
      await expect(harmony.getByLabel(tx("tree.harmonyA11y", { count, term: "Horizon", owner }), { exact: true })).toBeVisible();
    await expect(
      harmony.getByLabel(tx("tree.harmonyA11y", { count: 0, term: "Paths", owner: tx("ownership.personalOf", { name: names.a }) }), {
        exact: true,
      }),
    ).toBeVisible();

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
    // One item per layer, side by side (C-3), each named "{count} {term}".
    const items = solo.getByRole("list").filter({ hasText: "Horizon" }).getByRole("listitem");
    await expect(items).toHaveCount(3);
    for (const [i, name] of ["1\u00a0Horizon", "0\u00a0Paths", "0\u00a0Roots"].entries())
      await expect(items.nth(i)).toHaveAccessibleName(name);
  });
});

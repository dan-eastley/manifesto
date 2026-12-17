import { addNode, beginCheckin, expect, growth, openActivity, plantChain, t, test, ui } from "../app";

test.describe("UC-16 Partner awareness", { tag: "@UC-16" }, () => {
  test("the story shows the partner's adds, edits and check-ins, filterable per person", async ({ couple }) => {
    const { a, b, names } = couple;
    await plantChain(b, { horizon: "Jo's Horizon", path: "Jo's Path", root: "Jo's Root" });
    await beginCheckin(b, "reflection");
    await growth(b, "growing").first().click();
    await ui(b).button(t("checkins.finish")).click();
    await addNode(a, { name: "Sam's Horizon" });

    await a.goto("/activity");
    await expect(a.getByText(t("trace.created", { who: names.b, term: "a Horizon", name: "Jo's Horizon" }))).toBeVisible();
    await expect(a.getByText(t("trace.checked_in", { who: names.b, level: "Reflection" }))).toBeVisible();

    // Filter to the partner only.
    await a
      .getByRole("radiogroup", { name: t("activity.filterA11y") })
      .getByRole("radio", { name: names.b, exact: true })
      .click();
    await expect(a.getByText(t("trace.created", { who: "You", term: "a Horizon", name: "Sam's Horizon" }))).toHaveCount(0);
    await expect(a.getByText(t("trace.created", { who: names.b, term: "a Horizon", name: "Jo's Horizon" }))).toBeVisible();
  });

  test("solo: no per-person filter", async ({ solo }) => {
    await addNode(solo, { name: "Something" });
    await openActivity(solo);
    await expect(solo.getByRole("radiogroup", { name: t("activity.filterA11y") })).toHaveCount(0);
  });
});

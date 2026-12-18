import { addNode, APP_ALERT, expect, openActivity, t, test, ui } from "../app";

test.describe("UC-03 First shared Horizon", { tag: "@UC-03" }, () => {
  test("first Horizon from the empty Home is shared, in years, and traced for both", async ({ couple }) => {
    const { a, b, names } = couple;
    const u = ui(a);

    // Empty Home invites the first Horizon.
    await u.tab("home").click();
    await u.link(t("home.firstHorizon")).click();
    await expect(u.heading(t("editor.newTitle", { term: "Horizon" }))).toBeVisible();
    await expect(u.radio(t("ownership.shared"))).toHaveAttribute("aria-checked", "true");
    await u.button(t("editor.addDetail")).click();
    const slider = a.getByRole("slider", { name: t("fields.horizonValue.label.strategy") });
    await expect(slider).toHaveAttribute("aria-valuetext", /\d+ years$/);
    await u.field(t("fields.name.label")).fill("Grow Together");
    await u.button(t("editor.save")).click();
    await a.waitForURL(/\/manifesto\/node\//);

    // Tree: Together, "over the next N years".
    await u.tab("manifesto").click();
    await a.waitForURL(/\/manifesto$/);
    await expect(a.getByText("Grow Together", { exact: true })).toBeVisible();
    await expect(a.getByText(/^Together · over the next \d+ years$/)).toBeVisible();

    // A's story says "You", B's says the name.
    await openActivity(a);
    await expect(a.getByText(t("trace.created", { who: "You", term: "a Horizon", name: "Grow Together" }))).toBeVisible();
    await b.goto("/activity"); // the old Activity link lands on the open section
    await expect(b.getByText(t("trace.created", { who: names.a, term: "a Horizon", name: "Grow Together" }))).toBeVisible();
  });

  test("a name is required", async ({ solo }) => {
    const u = ui(solo);
    await solo.goto("/manifesto/new?type=strategy");
    await u.button(t("editor.save")).click();
    await expect(solo.locator(APP_ALERT)).toHaveText(t("editor.nameRequired"));
    await expect(solo).toHaveURL(/\/manifesto\/new/);
  });

  test("the time horizon slider stays within the layer's range, and saves", async ({ solo }) => {
    const u = ui(solo);
    await solo.goto("/manifesto/new?type=strategy");
    await u.field(t("fields.name.label")).fill("Far Off");
    await u.button(t("editor.addDetail")).click();
    const slider = solo.getByRole("slider", { name: t("fields.horizonValue.label.strategy") });
    await slider.focus();
    await slider.press("End");
    const max = await slider.getAttribute("max");
    await expect(slider).toHaveValue(max!);
    await slider.press("ArrowRight"); // can't go past the end
    await expect(slider).toHaveValue(max!);
    await u.button(t("editor.save")).click();
    await solo.waitForURL(/\/manifesto\/node\//);
    await expect(solo.getByText(new RegExp(`over the next ${max} years`))).toBeVisible();
  });

  test("the new entry is reachable by its link", async ({ solo }) => {
    const id = await addNode(solo, { name: "Linkable" });
    await solo.goto(`/manifesto/node/${id}`);
    await expect(ui(solo).heading("Linkable")).toBeVisible();
  });
});

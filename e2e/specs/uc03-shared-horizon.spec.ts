import { APP_ALERT, addNode, expect, t, test, ui } from "../app";

test.describe("UC-03 First shared Horizon", { tag: "@UC-03" }, () => {
  test("first Horizon from the empty Home is shared, in years, and traced for both", async ({ couple }) => {
    const { a, b, names } = couple;
    const u = ui(a);

    // Empty Home invites the first Horizon.
    await u.tab("home").click();
    await u.button(t("home.firstHorizon")).click();
    await expect(u.heading(t("editor.newTitle", { term: "Horizon" }))).toBeVisible();
    await expect(u.radio(t("ownership.shared"))).toHaveAttribute("aria-checked", "true");
    await u.button(t("editor.addDetail")).click();
    await expect(a.getByText("years", { exact: true })).toBeVisible();
    await u.field(t("fields.name.label")).fill("Grow Together");
    await u.button(t("editor.save")).click();
    await a.waitForURL(/\/manifesto\/node\//);

    // Tree: Together, "over the next N years".
    await u.tab("manifesto").click();
    await expect(ui(a).title("Grow Together")).toBeVisible();
    await expect(a.getByText(/^Together · over the next \d+ years$/)).toBeVisible();

    // A's story says "You", B's says the name.
    await u.tab("activity").click();
    await expect(a.getByText(t("trace.created", { who: "You", term: "a Horizon", name: "Grow Together" }))).toBeVisible();
    await b.goto("/activity");
    await expect(b.getByText(t("trace.created", { who: names.a, term: "a Horizon", name: "Grow Together" }))).toBeVisible();
  });

  test("a name is required", async ({ solo }) => {
    const u = ui(solo);
    await solo.goto("/manifesto/new?type=strategy");
    await u.button(t("editor.save")).click();
    await expect(solo.locator(APP_ALERT)).toHaveText(t("editor.nameRequired"));
    await expect(solo).toHaveURL(/\/manifesto\/new/);
  });

  test("an out-of-range time horizon is refused", async ({ solo }) => {
    const u = ui(solo);
    await solo.goto("/manifesto/new?type=strategy");
    await u.field(t("fields.name.label")).fill("Too far");
    await u.button(t("editor.addDetail")).click();
    await u.field(t("fields.horizonValue.label")).fill("999");
    await u.button(t("editor.save")).click();
    await expect(solo.getByText(/^Choose between \d+ and \d+\.$/)).toBeVisible();
  });

  test("the new entry is reachable by its link", async ({ solo }) => {
    const id = await addNode(solo, { name: "Linkable" });
    await solo.goto(`/manifesto/node/${id}`);
    await expect(ui(solo).heading("Linkable")).toBeVisible();
  });
});

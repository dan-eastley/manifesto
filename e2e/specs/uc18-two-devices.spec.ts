import { addNode, expect, openHistory, t, test, ui } from "../app";

test.describe("UC-18 Two devices", { tag: "@UC-18" }, () => {
  // Live presence/updates ride on Pusher, which the suite runs without; the fallback
  // (refetch on focus/navigation) and last-write-wins are what's checked here.
  test("both edit the same entry: last write wins, both are traced", async ({ couple }) => {
    const { a, b, names } = couple;
    const id = await addNode(a, { name: "Shared Plan" });

    await b.goto(`/manifesto/node/${id}/edit`);
    await a.goto(`/manifesto/node/${id}/edit`);
    await ui(a).field(t("fields.name.label")).fill("Plan A");
    await ui(a).button(t("editor.save")).click();
    await expect(ui(a).heading("Plan A")).toBeVisible();

    await ui(b).field(t("fields.name.label")).fill("Plan B");
    await ui(b).button(t("editor.save")).click();
    await expect(ui(b).heading("Plan B")).toBeVisible();

    await a.goto(`/manifesto/node/${id}`);
    await expect(ui(a).heading("Plan B")).toBeVisible();
    await openHistory(a);
    await expect(a.getByText(t("trace.updated", { who: "You", term: "a Horizon", name: "Plan A" }))).toBeVisible();
    await expect(a.getByText(t("trace.updated", { who: names.b, term: "a Horizon", name: "Plan B" }))).toBeVisible();
  });

  test("the partner's new entry appears without signing out", async ({ couple }) => {
    const { a, b } = couple;
    await a.goto("/manifesto");
    await addNode(b, { name: "Fresh From Jo" });
    await a.goto("/manifesto");
    await expect(a.getByText("Fresh From Jo")).toBeVisible();
  });
});

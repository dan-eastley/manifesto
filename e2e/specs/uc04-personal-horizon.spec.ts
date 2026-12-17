import { addNode, expect, openHistory, t, test, ui } from "../app";

test.describe("UC-04 Personal Horizon", { tag: "@UC-04" }, () => {
  test("Personal names an owner but either partner can tend it, with true attribution", async ({ couple }) => {
    const { a, b, names } = couple;

    // A adds a Personal Horizon that is about B.
    const id = await addNode(a, { name: "Run a Marathon", personal: true, owner: names.b });
    await ui(a).tab("manifesto").click();
    await expect(a.getByText(new RegExp(`^${t("ownership.personalOf", { name: names.b })} · `))).toBeVisible();

    // B (the owner) edits it — and so could A: ownership never gates edits.
    await b.goto(`/manifesto/node/${id}`);
    await ui(b).button(t("node.edit")).click();
    await ui(b).field(t("fields.name.label")).fill("Run a Half Marathon");
    await ui(b).button(t("editor.save")).click();
    await expect(ui(b).heading("Run a Half Marathon")).toBeVisible();

    // History on the entry shows both people.
    await a.goto(`/manifesto/node/${id}`);
    await openHistory(a);
    await expect(a.getByText(t("trace.created", { who: "You", term: "a Horizon", name: "Run a Marathon" }))).toBeVisible();
    await expect(a.getByText(t("trace.updated", { who: names.b, term: "a Horizon", name: "Run a Half Marathon" }))).toBeVisible();
  });

  test("solo, Personal is simply yours (no 'Whose is it?')", async ({ solo }) => {
    await solo.goto("/manifesto/new?type=strategy");
    await ui(solo).radio(t("ownership.individual")).click();
    await expect(solo.getByText(t("ownership.individualDesc"))).toBeVisible();
    await expect(solo.getByRole("radiogroup", { name: t("fields.whose.label") })).toHaveCount(0);
  });
});

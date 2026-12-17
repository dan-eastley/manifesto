import { addNode, chooseAuthor, expect, t, test, ui } from "../app";

test.describe("UC-06 Active author", { tag: "@UC-06" }, () => {
  test("attribution follows 'You're here as', with no change of login", async ({ couple }) => {
    const { a, b, names } = couple;
    await expect(a.getByText(`${t("activeAuthor.label")}:`)).toBeVisible();

    // As Together → "You both".
    await chooseAuthor(a, t("author.together"));
    await addNode(a, { name: "Date Night" });
    // As the partner (sitting at A's device) → B's name, from B's point of view "You".
    await chooseAuthor(a, names.b);
    await addNode(a, { name: "Learn Spanish", personal: true, owner: names.b });

    await ui(a).tab("activity").click();
    await expect(a.getByText(t("trace.created", { who: t("author.youBoth"), term: "a Horizon", name: "Date Night" }))).toBeVisible();
    await b.goto("/activity");
    await expect(b.getByText(t("trace.created", { who: "You", term: "a Horizon", name: "Learn Spanish" }))).toBeVisible();

    // The choice sticks on this device across reloads.
    await a.reload();
    await expect(a.getByRole("button", { name: t("activeAuthor.switchA11y", { name: names.b }) })).toBeVisible();
  });
});

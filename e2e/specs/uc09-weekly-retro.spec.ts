import { beginCheckin, expect, growth, plantChain, t, test, tx, ui } from "../app";

test.describe("UC-09 Weekly Retrospective", { tag: "@UC-09" }, () => {
  test("each Path: overall growth plus two radio-only questions", async ({ couple }) => {
    const { a } = couple;
    const u = ui(a);
    await plantChain(a, { horizon: "Strong Team", path: "Share the Load", root: "Sunday Plan" });

    await beginCheckin(a, "retrospective");
    await expect(a.getByText(t("checkins.overall"))).toBeVisible();
    await growth(a, "wilting").first().click();

    // Two questions, answered by radio only (no free text anywhere).
    const groups = a.getByRole("radiogroup");
    await expect(groups).toHaveCount(3); // growth + 2 questions
    await expect(a.getByRole("textbox")).toHaveCount(0);
    for (const i of [1, 2]) await groups.nth(i).getByRole("radio").last().click();

    await u.button(t("checkins.finish")).click();
    await expect(u.heading(t("prompts.title"))).toBeVisible();
    // Wilting is surfaced gently.
    await expect(a.getByText(tx("prompts.wilting", { name: "Share the Load" }))).toBeVisible();
  });
});

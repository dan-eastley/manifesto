import { beginCheckin, expect, growth, plantChain, t, test, tx, ui } from "../app";

test.describe("UC-10 Seasonal, together", { tag: "@UC-10" }, () => {
  test("defaults to Together, one question per view with Skip, and a shortcut to revisit", async ({ couple }) => {
    const { a } = couple;
    const u = ui(a);
    const { horizon } = await plantChain(a, { horizon: "Build a Home", path: "Save Monthly", root: "No Impulse Buys" });

    await beginCheckin(a, "seasonal");
    await expect(a.getByRole("button", { name: t("activeAuthor.switchA11y", { name: t("author.together") }) })).toBeVisible();
    await expect(a.getByText(t("checkins.seasonalIntro"))).toBeVisible();
    await expect(a.getByText(t("checkins.stillTrue"))).toBeVisible();
    await expect(a.getByRole("link", { name: t("checkins.revisit", { term: "Horizon" }) })).toBeVisible();

    await growth(a, "sprouting").first().click();
    await u.button(t("checkins.next")).click();

    // Question views: Skip moves on without answering.
    await expect(u.button(t("checkins.skip"))).toBeVisible();
    await u.button(t("checkins.skip")).click();
    // Answer the last one "no longer / retire"-style if offered, else any option.
    await a.getByRole("radiogroup").last().getByRole("radio").last().click();
    await u.button(t("checkins.finish")).click();
    await expect(u.heading(t("prompts.title"))).toBeVisible();

    // A prompt's Open goes to the entry, where Edit is one tap away.
    const open = u.button(t("prompts.open"));
    if (await open.count()) {
      await open.first().click();
      await a.waitForURL(`**/manifesto/node/${horizon}`);
      await expect(u.button(t("node.edit"))).toBeVisible();
    } else {
      await expect(a.getByText(tx("prompts.none"))).toBeVisible();
    }
  });
});

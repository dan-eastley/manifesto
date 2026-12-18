import { beginCheckin, expect, growth, plantChain, t, test, tx, ui } from "../app";

test.describe("UC-10 Seasonal, together", { tag: "@UC-10" }, () => {
  test("choose Together, one question per view with Skip, help and the Horizon's details", async ({ couple }) => {
    const { a } = couple;
    const u = ui(a);
    const { horizon } = await plantChain(a, { horizon: "Build a Home", path: "Save Monthly", root: "No Impulse Buys" });

    // The hub asks how you're checking in; Together is one voice for you both.
    await u.tab("checkins").click();
    await u.radio(t("checkins.voiceTogether")).click();
    await beginCheckin(a, "seasonal");
    await expect(a.getByRole("button", { name: t("activeAuthor.switchA11y", { name: t("author.together") }) })).toBeVisible();
    await expect(a.getByText(t("checkins.voiceChipTogether"))).toBeVisible();
    await expect(a.getByText(t("checkins.tagTogether"))).toBeVisible();
    await expect(a.getByText(t("checkins.seasonalIntro"))).toBeVisible();
    await expect(a.getByText(t("checkins.stillTrue"))).toBeVisible();

    // "?" explains what a Seasonal is; "View details" shows the Horizon without leaving.
    await u.button(t("checkins.helpA11y", { level: "Seasonal" })).click();
    await expect(a.getByRole("dialog", { name: tx("checkins.about.seasonal.title") })).toBeVisible();
    await u.button(t("common.close")).last().click();
    await u.button(t("checkins.details")).click();
    await expect(a.getByRole("dialog", { name: "Build a Home" })).toBeVisible();
    await expect(u.button(t("checkins.detailsOpen", { term: "Horizon" }))).toBeVisible();
    await u.button(t("common.close")).last().click();

    await growth(a, "sprouting").first().click();
    await u.button(t("checkins.next")).click();

    // Question views: Skip moves on without answering.
    await expect(u.button(t("checkins.skip"))).toBeVisible();
    await u.button(t("checkins.skip")).click();
    // Progress counts Horizons, not views; the dots cover this Horizon's questions only.
    await expect(a.getByText(t("checkins.progress", { term: "Horizon", current: 1, total: 1 }))).toBeVisible();
    // Skip on through this Horizon's questions to the end.
    const finish = u.button(t("checkins.finish"));
    for (let step = 3; step < 25; step++) {
      if (await finish.isVisible()) break;
      await u.button(t("checkins.skip")).click();
    }
    await finish.click();
    await expect(u.heading(t("prompts.title"))).toBeVisible();

    // A prompt's Open goes to the entry, where Edit is one tap away.
    const open = u.link(t("prompts.open"));
    if (await open.count()) {
      await open.first().click();
      await a.waitForURL(`**/manifesto/node/${horizon}`);
      await expect(u.link(t("node.edit"))).toBeVisible();
    } else {
      await expect(a.getByText(tx("prompts.none"))).toBeVisible();
    }
  });
});

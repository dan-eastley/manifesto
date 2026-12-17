import { beginCheckin, expect, growth, plantChain, t, test, tx, ui } from "../app";

test.describe("UC-11 Spot drift", { tag: "@UC-11" }, () => {
  test("Home shows a growth line per series after a check-in", async ({ solo }) => {
    const u = ui(solo);
    await plantChain(solo, { horizon: "H", path: "P", root: "Daily Walk" });
    await u.tab("home").click();
    await expect(solo.getByText(t("home.growingEmpty"))).toBeVisible();

    await beginCheckin(solo, "reflection");
    await growth(solo, "thriving").first().click();
    await u.button(t("checkins.finish")).click();
    await u.button(t("checkins.done")).click();

    await u.tab("home").click();
    await expect(solo.getByText(t("home.growingTitle"))).toBeVisible();
    await expect(solo.getByText(t("home.growingEmpty"))).toHaveCount(0);
    await expect(solo.getByText(/^(Above|On|Below) the line|^Not enough yet/).first()).toBeVisible();
  });
});

test.describe("UC-12 Divergence", { tag: "@UC-12" }, () => {
  test("seeing the same Root differently is raised kindly, and can be dismissed", async ({ couple }) => {
    const { a, b } = couple;
    await plantChain(a, { horizon: "Us", path: "Kindness", root: "Say Thank You" });

    await beginCheckin(a, "reflection");
    await growth(a, "thriving").first().click();
    await ui(a).button(t("checkins.finish")).click();
    await ui(a).button(t("checkins.done")).click();

    await beginCheckin(b, "reflection");
    await growth(b, "perishing").first().click();
    await ui(b).button(t("checkins.finish")).click();

    const mismatch = b.getByText(tx("prompts.mismatch", { name: "Say Thank You" }));
    await expect(mismatch).toBeVisible();
    // Never judgemental: no "fail", "bad", "wrong" in any prompt.
    await expect(b.locator("body")).not.toContainText(/\b(fail|failed|bad|wrong|blame)\b/i);
    const card = b
      .locator("div")
      .filter({ has: mismatch })
      .filter({ has: b.getByRole("button", { name: t("prompts.notNow") }) })
      .last();
    await card.getByRole("button", { name: t("prompts.notNow"), exact: true }).click();
    await expect(mismatch).toHaveCount(0);
  });
});

test.describe("UC-13 Celebrate", { tag: "@UC-13" }, () => {
  test("thriving is celebrated as prominently as drift is raised", async ({ solo }) => {
    const u = ui(solo);
    await plantChain(solo, { horizon: "H", path: "P", root: "Morning Coffee Together" });
    await beginCheckin(solo, "reflection");
    await growth(solo, "thriving").first().click();
    await u.button(t("checkins.finish")).click();
    const celebrate = solo.getByText(tx("prompts.thriving", { name: "Morning Coffee Together" }));
    await expect(celebrate).toBeVisible();
    await expect(solo.getByText("🌳")).toBeVisible();
    // Same actions as any other prompt.
    await expect(u.button(t("prompts.open"))).toBeVisible();
    await expect(u.button(t("prompts.notNow"))).toBeVisible();
  });
});

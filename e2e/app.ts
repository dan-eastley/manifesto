/**
 * Shared steps for the use-case specs. Selectors are accessible roles + the app's own
 * copy (imported from the locale), so a copy change updates the suite automatically and
 * a missing label fails loudly — which is also an accessibility check.
 */
import { setupClerkTestingToken } from "@clerk/testing/playwright";
import { test as base, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { NodeType, Rhythm } from "../config/constants";
import { t, tx, type TKey } from "../config/i18n";
import { TEST_CODE, testEmail } from "./clerk";

export { expect, t, tx };

const exact = { exact: true } as const;
export const ui = (page: Page) => ({
  button: (name: string | RegExp) => page.getByRole("button", { name, ...exact }),
  /** Controls that go somewhere are real links (open in a new tab, announced as links). */
  link: (name: string | RegExp) => page.getByRole("link", { name, ...exact }),
  field: (name: string) => page.getByRole("textbox", { name, ...exact }),
  radio: (name: string | RegExp) => page.getByRole("radio", { name, ...exact }),
  heading: (name: string | RegExp) => page.getByRole("heading", { name, ...exact }),
  /** The screen title (h1) — sections may repeat the same words as an h2. */
  title: (name: string | RegExp) => page.getByRole("heading", { name, level: 1 }),
  text: (s: string | RegExp) => page.getByText(s, typeof s === "string" ? exact : undefined),
  tab: (key: "home" | "manifesto" | "checkins" | "settings") => page.getByRole("link", { name: t(`nav.${key}` as TKey), ...exact }),
});

export const CODE_PATTERN = /\b[A-Z0-9]{4}-[A-Z0-9]{4}\b/;

/** Clerk's testing token, when a secret key is available (bypasses bot protection). */
export async function clerkToken(page: Page) {
  if (process.env.CLERK_SECRET_KEY) await setupClerkTestingToken({ page });
}

/** Email → code on the Welcome screen. Lands on orientation (new) or home (oriented). */
export async function signInWithEmail(page: Page, email: string) {
  const u = ui(page);
  await clerkToken(page);
  await page.goto("/welcome");
  await u.field(t("welcome.emailLabel")).fill(email);
  await u.button(t("welcome.continue")).click();
  await expect(u.heading(t("welcome.checkEmail"))).toBeVisible();
  await u.field(t("welcome.codeLabel")).fill(TEST_CODE);
  await u.button(t("welcome.verify")).click();
  await page.waitForURL(/\/(orientation|home)$/);
}

/** Signs a brand-new Clerk test user up; returns their address. */
export async function signInFresh(page: Page, label: string) {
  const email = testEmail(label);
  await signInWithEmail(page, email);
  return email;
}

/** Orientation → Start. Returns the invite code shown on the invite card. */
export async function startManifesto(page: Page, name: string, opts: { manifesto?: string; rhythm?: Rhythm } = {}) {
  const u = ui(page);
  await u.field(t("orientation.displayNamePrompt")).fill(name);
  await u.button(t("common.continue")).click();
  await u.radio(t("orientation.start")).click();
  await u.button(t("common.continue")).click();
  if (opts.manifesto) await u.field(t("orientation.nameIt")).fill(opts.manifesto);
  if (opts.rhythm) await u.radio(tx(`rhythm.${opts.rhythm}.label`)).click();
  await u.button(t("orientation.create")).click();
  await expect(u.title(t("orientation.inviteNow"))).toBeVisible();
  const code = (await page.getByText(CODE_PATTERN).first().textContent())!.match(CODE_PATTERN)![0];
  await u.button(t("common.continue")).click();
  await skipTutorial(page);
  return code;
}

/** Orientation → Join with a code. */
export async function joinManifesto(page: Page, name: string, code: string) {
  const u = ui(page);
  await u.field(t("orientation.displayNamePrompt")).fill(name);
  await u.button(t("common.continue")).click();
  await u.radio(t("orientation.join")).click();
  await u.button(t("common.continue")).click();
  await u.field(t("orientation.enterCode")).fill(code);
  await u.button(t("orientation.joinCta")).click();
  await expect(u.heading(t("orientation.confirmTitle"))).toBeVisible();
  await u.button(t("orientation.confirmCta")).click();
  await skipTutorial(page);
}

/** The swipe-through primer that closes Orientation: skip it and land on Home. */
export async function skipTutorial(page: Page) {
  await expect(page.getByRole("region", { name: t("tutorial.a11y") })).toBeVisible();
  await ui(page).button(t("tutorial.skip")).click();
  await page.waitForURL("**/home");
}

/** The Manifesto page's "Manifesto Activity" section (formerly the Activity tab), opened. */
export async function openActivity(page: Page) {
  const u = ui(page);
  await u.tab("manifesto").click();
  await page.waitForURL(/\/manifesto(\?.*)?$/);
  const toggle = u.button(t("tree.activity"));
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

export type NewNode = {
  type?: NodeType;
  name: string;
  parentId?: string;
  personal?: boolean;
  /** Display name of the owner, when paired. */
  owner?: string;
  statement?: string;
};

/** Adds an entry through the editor; returns its id (from the detail page URL). */
export async function addNode(page: Page, n: NewNode) {
  const u = ui(page);
  const type = n.type ?? "strategy";
  await page.goto(`/manifesto/new?type=${type}${n.parentId ? `&parent=${n.parentId}` : ""}`);
  if (n.personal) {
    await u.radio(t("ownership.individual")).click();
    if (n.owner)
      await page
        .getByRole("radiogroup", { name: t("fields.whose.label") })
        .getByRole("radio", { name: n.owner, ...exact })
        .click();
  }
  await u.field(t("fields.name.label")).fill(n.name);
  if (n.statement) {
    await u.button(t("editor.addDetail")).click();
    await u.field(t(n.personal ? "fields.statement.label.individual" : "fields.statement.label.shared")).fill(n.statement);
  }
  await u.button(t("editor.save")).click();
  await page.waitForURL(/\/manifesto\/node\/[^/]+$/);
  await expect(u.heading(n.name)).toBeVisible();
  return page.url().split("/").pop()!;
}

/** A Horizon → Path → Root chain, the minimum for every check-in level. */
export async function plantChain(page: Page, names: { horizon: string; path: string; root: string }, personal = false) {
  const horizon = await addNode(page, { name: names.horizon, personal });
  const path = await addNode(page, { type: "principle", name: names.path, parentId: horizon, personal });
  const root = await addNode(page, { type: "guardrail", name: names.root, parentId: path, personal });
  return { horizon, path, root };
}

/** A node's "{Term} Activity" section on its detail page, opened. */
export async function openHistory(page: Page, term: "Horizon" | "Path" | "Root" = "Horizon") {
  const toggle = ui(page).button(t("node.history", { term }));
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

/** Header "You're here as" switch (only shown once paired). */
export async function chooseAuthor(page: Page, label: string) {
  await page.getByRole("button", { name: /^Change who's here/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("radio", { name: label, ...exact })
    .click();
  await expect(page.getByRole("button", { name: t("activeAuthor.switchA11y", { name: label }), ...exact })).toBeVisible();
}

/** Opens a check-in level from the hub (Begin when due, "Check in early" otherwise). */
export async function beginCheckin(page: Page, level: "reflection" | "retrospective" | "seasonal") {
  await ui(page).tab("checkins").click();
  // The innermost block holding both this level's description and a start button.
  const card = page
    .locator("div")
    .filter({ has: page.getByText(tx(`checkins.levelDesc.${level}`), { exact: true }) })
    .filter({ has: page.getByRole("link") })
    .last();
  await card.getByRole("link", { name: new RegExp(`^(${t("checkins.begin")}|${t("checkins.early")})$`) }).click();
  await page.waitForURL(`**/checkins/${level}`);
}

/** A growth choice in the check-in scale ("Thriving — I'm thriving at this"). */
export const growth = (page: Page, key: "thriving" | "growing" | "sprouting" | "wilting" | "perishing") =>
  page.getByRole("radio", { name: new RegExp(`^${tx(`growth.${key}.label`)} — `) });

/**
 * Vercel's preview protection: the bypass header goes to the app's own origin only. Sent
 * to third parties (Clerk) it would trigger CORS preflights they refuse.
 */
export const bypassHeaders: Record<string, string> = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  ? { "x-vercel-protection-bypass": process.env.VERCEL_AUTOMATION_BYPASS_SECRET }
  : {};

async function withBypass(context: BrowserContext, baseURL: string | undefined) {
  if (!bypassHeaders["x-vercel-protection-bypass"] || !baseURL) return;
  const origin = new URL(baseURL).origin;
  await context.route(
    (url) => url.origin === origin,
    (route) => route.continue({ headers: { ...route.request().headers(), ...bypassHeaders } }),
  );
}

export async function newPage(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext();
  await withBypass(context, baseURL);
  return context.newPage();
}

type Fixtures = {
  /** Signed in, oriented, alone ("Sam"). */
  solo: Page;
  /** Two partners in one manifesto, each in their own browser context. */
  couple: { a: Page; b: Page; names: { a: string; b: string } };
};

export const test = base.extend<Fixtures>({
  context: async ({ context, baseURL }, use) => {
    await withBypass(context, baseURL);
    await use(context);
  },
  solo: async ({ page }, use) => {
    await signInFresh(page, "solo");
    await startManifesto(page, "Sam");
    await use(page);
  },
  couple: async ({ browser, baseURL }, use) => {
    const names = { a: "Sam", b: "Jo" };
    const a = await newPage(browser, baseURL);
    const b = await newPage(browser, baseURL);
    await signInFresh(a, "a");
    const code = await startManifesto(a, names.a);
    await signInFresh(b, "b");
    await joinManifesto(b, names.b, code);
    await a.reload();
    await use({ a, b, names });
    await a.context().close();
    await b.context().close();
  },
});

/** App-rendered alerts only — excludes Next.js's always-present (empty) route announcer. */
export const APP_ALERT = '[role="alert"]:not(#__next-route-announcer__)';

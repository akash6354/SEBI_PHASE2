import { test, expect, type Page } from "@playwright/test";

const user = () => `e2e_${Date.now().toString(36)}`;

async function signIn(page: Page, name = user()) {
  await page.goto("/start");
  await page.getByPlaceholder("username").fill(name);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  return name;
}

type Served = { options: { id: string }[]; correctOption: string } | null;

/** Runs `trigger` and returns the question the player itself loaded in response (no racing second fetch). */
async function loadQuestion(page: Page, trigger: () => Promise<unknown>): Promise<Served> {
  const res = page.waitForResponse((r) => /\/api\/sessions\/[^/]+\/next/.test(r.url()) && r.request().method() === "GET");
  await trigger();
  const q = ((await (await res).json()).question ?? null) as Served;
  if (q) await expect(page.getByRole("radio").first()).toBeVisible();
  return q;
}

/** Answers the displayed question: the right option, or (wrong=true) the first wrong one. */
async function answer(page: Page, q: NonNullable<Served>, wrong: boolean) {
  const idx = q.options.findIndex((o) => (wrong ? o.id !== q.correctOption : o.id === q.correctOption));
  await page.keyboard.press(String(idx + 1));
  await expect(page.getByText(/^Correct|Not this time|Skipped/).first()).toBeVisible();
}

test("username → same user on a second browser context, session survives reload", async ({ page, browser }) => {
  const name = await signIn(page);
  await page.reload();
  // The dashboard greets by time of day ("Good evening, <name>.").
  const greeting = (n: string) => ({ name: new RegExp(`, ${n}\\.?$`), level: 1 } as const);
  await expect(page.getByRole("heading", greeting(name))).toBeVisible();
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await signIn(p2, name.toUpperCase());
  await expect(p2.getByRole("heading", greeting(name))).toBeVisible();
  await other.close();
});

test("learn → gauntlet → doubt → resolve progress", async ({ page }) => {
  await signIn(page);
  await page.goto("/topic/ds.stack.basics");
  await expect(page.getByRole("tab", { name: /The idea/ })).toBeVisible();
  let q = await loadQuestion(page, () => page.getByRole("button", { name: /Practise this topic/ }).click());
  await expect(page).toHaveURL(/\/practice\//);
  expect(q).not.toBeNull();
  // Miss one on purpose, then answer a few correctly.
  await answer(page, q!, true);
  await expect(page.getByText(/in your doubts/).first()).toBeVisible();
  for (let i = 0; i < 4; i++) {
    q = await loadQuestion(page, () => page.keyboard.press("n"));
    if (!q) break;
    await answer(page, q, false);
    await expect(page.getByText(/^Correct/).first()).toBeVisible();
  }
  await page.goto("/doubts");
  // The doubt shows its resolution progress (two fresh correct answers on two different days).
  await expect(page.getByText(/[01] of 2 done/).first()).toBeVisible();
});

test("full Paper 2 mock: exam hall, palette, submit, analysis", async ({ page }) => {
  await signIn(page);
  await page.goto("/mock");
  await page.getByRole("link", { name: "Start weekly test" }).click();
  // Instructions screen, as in the real exam: accept, then begin.
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "I am ready to begin" }).click();
  await expect(page.getByText("Choose a question")).toBeVisible();
  await page.keyboard.press("1");
  await page.getByRole("button", { name: "Mark for Review & Next" }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await page.getByRole("button", { name: "Yes, submit" }).click();
  await expect(page.getByText("Your test has been submitted.")).toBeVisible();
  await page.getByRole("link", { name: "View result & analysis" }).click();
  await expect(page.getByRole("heading", { name: "Weekly test result" })).toBeVisible();
  await expect(page.getByText("Skipped", { exact: true }).first()).toBeVisible();
});

test("writing task with a rewrite and a diff", async ({ page }) => {
  await signIn(page);
  await page.goto("/writing/task/pre-002");
  const box = page.getByLabel("Your answer");
  await box.fill("Plumbing of Finance\nPayment, clearing and depository systems decide whether trades complete. Reforms such as shorter settlement and margins made markets safer.");
  await page.getByRole("button", { name: "Submit for feedback" }).click();
  // With an AI key, grading can wait out free-tier rate limits (Groq: ~8k tokens/min).
  await expect(page.getByText("Version 1")).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "Rewrite this" }).click();
  await box.fill("Market Plumbing Matters\nPayment, clearing and depository systems decide whether and how fast trades settle and how defaults are handled. Shorter settlement, margins, default funds and electronic holdings have made markets safer and cheaper for all.");
  await page.getByRole("button", { name: "Submit rewrite" }).click();
  await expect(page.getByText("Version 2")).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText(/Changes from v1 to v2/)).toBeVisible();
});

test("offline: answers queue and sync when back online", async ({ page, context }) => {
  await signIn(page);
  await page.goto("/topic/ds.stack.basics");
  await page.getByRole("button", { name: "Download for offline" }).click();
  await expect(page.getByText(/Saved \d+ questions offline/)).toBeVisible();
  await page.goto("/offline-packs");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Practise" }).first().click();
  await page.locator("button:has(kbd)").first().click();
  await expect(page.getByText(/1 answers waiting to sync/)).toBeVisible();
  await context.setOffline(false);
  await page.goto("/dashboard");
  // The header sync indicator flushes the queue on load / when the browser comes back online.
  await expect.poll(async () => page.evaluate(async () => {
    const r = await fetch("/api/me/export");
    return ((await r.json()).data.attempts as unknown[]).length;
  }), { timeout: 60_000 }).toBeGreaterThan(0);
});

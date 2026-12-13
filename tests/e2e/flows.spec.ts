import { test, expect, type Page } from "@playwright/test";

const user = () => `e2e_${Date.now().toString(36)}`;

async function signIn(page: Page, name = user()) {
  await page.goto("/start");
  await page.getByPlaceholder("username").fill(name);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  return name;
}

/** Answers the current question: the right option, or (wrong=true) the first wrong one. */
async function answer(page: Page, wrong: boolean) {
  const q = await page.evaluate(async () => {
    const id = location.pathname.split("/").pop();
    const r = await fetch(`/api/sessions/${id}/next`);
    return (await r.json()).question as { options: { id: string }[]; correctOption: string } | null;
  });
  if (!q) return false;
  const idx = q.options.findIndex((o) => (wrong ? o.id !== q.correctOption : o.id === q.correctOption));
  await page.keyboard.press(String(idx + 1));
  await expect(page.getByText(/Correct|Not quite|Skipped/).first()).toBeVisible();
  return true;
}

test("username → same user on a second browser context, session survives reload", async ({ page, browser }) => {
  const name = await signIn(page);
  await page.reload();
  await expect(page.getByText(`Hello, ${name}`)).toBeVisible();
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await signIn(p2, name.toUpperCase());
  await expect(p2.getByText(`Hello, ${name}`)).toBeVisible();
  await other.close();
});

test("learn → gauntlet → doubt → resolve progress", async ({ page }) => {
  await signIn(page);
  await page.goto("/topic/ds.stack.basics");
  await expect(page.getByRole("tab", { name: /The idea/ })).toBeVisible();
  await page.getByRole("button", { name: /Start the Topic Gauntlet/ }).click();
  await expect(page).toHaveURL(/\/practice\//);
  // Miss one on purpose, then answer a few correctly.
  await answer(page, true);
  await expect(page.getByText(/added to Doubts/)).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("n");
    if (!(await answer(page, false))) break;
  }
  await page.goto("/doubts");
  await expect(page.getByText(/0\/2 fresh wins|1\/2 fresh wins/).first()).toBeVisible();
});

test("full Paper 2 mock: palette, submit, analysis", async ({ page }) => {
  await signIn(page);
  await page.goto("/mock");
  await page.getByRole("button", { name: "Start weekly test" }).click();
  await expect(page.getByText("Question palette")).toBeVisible();
  await page.keyboard.press("1");
  await page.getByRole("button", { name: "Mark for review" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Submit mock" }).click();
  await expect(page.getByText(/analysis/)).toBeVisible();
  await expect(page.getByText(/Correct \/ wrong \/ skipped/)).toBeVisible();
});

test("writing task with a rewrite and a diff", async ({ page }) => {
  await signIn(page);
  await page.goto("/writing/task/pre-002");
  const box = page.getByLabel("Your answer");
  await box.fill("Plumbing of Finance\nPayment, clearing and depository systems decide whether trades complete. Reforms such as shorter settlement and margins made markets safer.");
  await page.getByRole("button", { name: "Submit for feedback" }).click();
  await expect(page.getByText("Version 1")).toBeVisible();
  await page.getByRole("button", { name: "Rewrite this" }).click();
  await box.fill("Market Plumbing Matters\nPayment, clearing and depository systems decide whether and how fast trades settle and how defaults are handled. Shorter settlement, margins, default funds and electronic holdings have made markets safer and cheaper for all.");
  await page.getByRole("button", { name: "Submit rewrite" }).click();
  await expect(page.getByText("Version 2")).toBeVisible();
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

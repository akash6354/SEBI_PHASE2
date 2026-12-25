// Screenshots every lesson visualizer after a few steps (dev aid). Usage: node scripts/dev/viz-shots.mjs <baseUrl> <outDir> <user> <node...>
import { chromium } from "@playwright/test";

const [base, out, user, ...nodes] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, colorScheme: "dark" });
await ctx.addCookies([{ name: "dryrun_user", value: user, url: base }]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
for (const n of nodes) {
  await page.goto(`${base}/topic/${n}#visual`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const figs = page.locator("section[data-section=visual]:not([hidden]) figure:has(button[aria-label='Step forward'])");
  const count = await figs.count();
  for (let k = 0; k < count; k++) {
    const fig = figs.nth(k);
    await fig.scrollIntoViewIfNeeded();
    const step = fig.getByRole("button", { name: "Step forward" });
    for (let s = 0; s < 6 && (await step.isEnabled()); s++) await step.click();
    await fig.screenshot({ path: `${out}/${n}-${k}.png` });
  }
  console.log(n, count, "visualizers");
}
console.log("page errors:", errors.length ? errors.join(" | ") : "none");
await browser.close();

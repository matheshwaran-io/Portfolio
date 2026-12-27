import { expect, test, type Page } from "@playwright/test";

// The one part of the page that needs a real graphics card. On machines without one these tests are skipped,
// and the fallback in site.spec.ts is what runs.
test.use({
  channel: "chromium",
  launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] },
});

const stage = (page: Page) => page.locator("[data-stage]");
const goTo = (page: Page, p: number) =>
  page.evaluate((p) => {
    const track = document.querySelector<HTMLElement>(".hero")!;
    scrollTo({ top: p * (track.offsetHeight - 2 * innerHeight), behavior: "instant" });
  }, p);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(stage(page)).toHaveAttribute("data-view", /live|flat/);
  test.skip((await stage(page).getAttribute("data-view")) !== "live", "no graphics card");
});

test("the words keep step with the glasses as the page scrolls", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await goTo(page, 0.4);
  await expect(stage(page)).toHaveAttribute("data-beat", "turn");
  await expect(page.locator(".cap-turn")).toHaveCSS("opacity", "1");
  await goTo(page, 0.76);
  await expect(stage(page)).toHaveAttribute("data-beat", "view");
  await expect(page.locator(".cap-turn")).toHaveCSS("opacity", "0");
  await expect(page.locator(".cap-left")).toHaveCSS("opacity", "1");
  await expect(page.locator(".cap-right")).toHaveCSS("opacity", "1");
  await expect(page.locator(".flat")).toBeHidden();
  await goTo(page, 0);
  await expect(stage(page)).toHaveAttribute("data-beat", "rest");
  await expect(page.getByRole("link", { name: "View projects" })).toBeVisible();
});

test("the glasses can be turned by dragging, and swing back", async ({ page }) => {
  await goTo(page, 0.42);
  await expect(page.locator(".cap-turn")).toHaveCSS("opacity", "1");
  await page.mouse.move(720, 420);
  await page.waitForTimeout(1200);
  const still = await stage(page).screenshot();
  await page.mouse.down();
  await page.mouse.move(980, 420, { steps: 8 });
  await page.waitForTimeout(300);
  expect((await stage(page).screenshot()).equals(still)).toBe(false);
  await page.mouse.move(720, 420, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await stage(page).screenshot()).equals(still), { timeout: 8000 }).toBe(true);
});

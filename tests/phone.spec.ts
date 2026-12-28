import { expect, test } from "@playwright/test";
import { menu, person } from "../lib/content";

test("nothing pushes the page sideways", async ({ page, viewport }) => {
  await page.goto("/");
  // innerWidth grows on a phone when something sticks out, so compare it with the real screen.
  const width = () => page.evaluate(() => Math.max(innerWidth, document.documentElement.scrollWidth));
  expect(await width()).toBe(viewport!.width);
  for (const { href } of menu) {
    await page.goto(href);
    for (const section of await page.locator("main section[id]").all()) {
      await section.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      expect(await width(), `${href} ${await section.getAttribute("id")}`).toBe(viewport!.width);
    }
    // The button at the end of the bar stays inside it.
    const [bar, last] = await Promise.all([".site-head", ".site-hello"].map((part) => page.locator(part).evaluate((el) => el.getBoundingClientRect().right)));
    expect(last).toBeLessThanOrEqual(bar);
  }
});

test("the resume can be read and downloaded on a phone", async ({ page, viewport }) => {
  await page.goto("/");
  await page.locator(".site-resume").tap();
  const dialog = page.getByRole("dialog", { name: "RESUME" });
  for (const name of ["Download PDF", "Open PDF"]) await expect(dialog.getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("link", { name: "Download PDF" }).tap()]);
  expect(file.suggestedFilename()).toBe(person.resumeFile);
  await dialog.getByRole("button", { name: "Read it large" }).tap();
  // Too wide for the screen on purpose, so the window scrolls in both directions.
  await expect.poll(async () => (await dialog.locator(".resume-paper").boundingBox())!.width).toBeGreaterThan(viewport!.width * 1.5);
  await dialog.locator(".resume-stage").evaluate((el) => el.scrollTo({ left: 200, top: 300, behavior: "instant" }));
  expect(await dialog.locator(".resume-stage").evaluate((el) => el.scrollLeft)).toBe(200);
  await dialog.getByRole("button", { name: "Close" }).tap();
  await expect(dialog).toBeHidden();
});

for (const path of ["/", "/about", "/projects", "/architecture", "/resources"]) test(`everything meant to be tapped is big enough on ${path}`, async ({ page }) => {
  await page.goto(path);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("main a, main button, main summary, main input, main select, header a, header button")]
      .filter((el) => el.checkVisibility({ visibilityProperty: true }))
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ el, box }) => (box.height < 24 || box.width < 24) && getComputedStyle(el).display !== "inline")
      .map(({ el, box }) => `${el.textContent} ${Math.round(box.width)}x${Math.round(box.height)}`),
  );
  expect(small).toEqual([]);
});

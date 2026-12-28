import { expect, test } from "@playwright/test";
import { projects, sections } from "../lib/content";

test("nothing pushes the page sideways", async ({ page, viewport }) => {
  await page.goto("/");
  // innerWidth grows on a phone when something sticks out, so compare it with the real screen.
  const width = () => page.evaluate(() => Math.max(innerWidth, document.documentElement.scrollWidth));
  expect(await width()).toBe(viewport!.width);
  for (const { id } of sections) {
    await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    expect(await width(), id).toBe(viewport!.width);
  }
  await page.goto("/resources");
  expect(await width(), "resources").toBe(viewport!.width);
});

test("the index works by touch", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Index/ }).tap();
  const index = page.getByRole("dialog", { name: "Index" });
  await index.getByRole("link", { name: "Projects" }).tap();
  await expect(index).toBeHidden();
  await expect(page.locator("#projects")).toBeInViewport();
  await page.getByRole("button", { name: /^Index/ }).tap();
  await index.getByRole("button", { name: /^Close/ }).tap();
  await expect(index).toBeHidden();
});

test("the résumé opens as a file, because Safari on phones cuts off an embedded one", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "View résumé" })).toHaveCount(0);
  await expect(page.locator(".foot").getByRole("link", { name: "View résumé" })).toHaveAttribute("href", "/resume.pdf");
});

test("a finger pulls the screen along under the lens, and still scrolls the page", async ({ page }) => {
  await page.goto("/");
  const { id, spots } = projects[2];
  const article = page.locator(`#${id}`);
  const plate = article.locator(".plate-window");
  await expect(plate).toHaveCSS("touch-action", "pan-y");
  await plate.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(article.getByRole("button", { name: spots[0].title })).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(1200);
  const left = () => article.locator("[data-part=sheet]").evaluate((el) => el.getBoundingClientRect().left);
  const start = await left();
  const touch = (type: string, x: number) =>
    plate.evaluate((el, [type, x]) => el.dispatchEvent(new PointerEvent(type as string, { pointerType: "touch", clientX: x as number, clientY: 400, bubbles: true })), [type, x]);
  await touch("pointerdown", 340);
  for (let x = 320; x >= 0; x -= 20) await touch("pointermove", x);
  await touch("pointerup", 0);
  await expect.poll(left).toBeLessThan(start - 200);
  await expect(article.getByRole("button", { name: spots[1].title })).toHaveAttribute("aria-pressed", "true");
  // Let go, it settles where that caption's own button would have put it.
  await page.waitForTimeout(1500);
  const settled = await left();
  await article.getByRole("button", { name: spots[1].title }).tap();
  await page.waitForTimeout(800);
  expect(await left()).toBeCloseTo(settled, 0);
  await article.getByRole("button", { name: spots[2].title }).tap();
  // The lens stays on the screen: it is the picture that moves.
  await expect.poll(() => article.evaluate((el) => {
    const lens = el.querySelector("[data-part=lens]")!.getBoundingClientRect();
    return lens.left > -20 && lens.right < innerWidth + 20 && el.querySelector("[data-part=sheet]")!.getBoundingClientRect().right < innerWidth + 1;
  })).toBe(true);
});

for (const path of ["/", "/resources"]) test(`everything meant to be tapped is big enough on ${path}`, async ({ page }) => {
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

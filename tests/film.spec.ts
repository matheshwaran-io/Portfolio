import { expect, test, type Page } from "@playwright/test";
import { systems } from "../lib/architecture";

// The one part of the page that needs a real graphics card. On machines without one these tests are skipped,
// and the fallback in site.spec.ts is what runs.
test.use({
  channel: "chromium",
  // Like a monitor with a colour profile of its own. Light without opacity gets lost there, and only there.
  launchOptions: { args: ["--force-color-profile=display-p3-d65", "--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] },
});

const stage = (page: Page) => page.locator("[data-stage]");
const goTo = (page: Page, p: number) =>
  page.evaluate((p) => {
    const track = document.querySelector<HTMLElement>(".hero")!;
    scrollTo({ top: p * (track.offsetHeight - 2 * innerHeight), behavior: "instant" });
  }, p);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // The intro plays wherever the film does. Escape ends it.
  await expect(page.locator(".intro:not([data-on])")).toHaveCount(0);
  await expect(async () => {
    await page.keyboard.press("Escape");
    await expect(page.locator(".intro")).toHaveCount(0, { timeout: 500 });
  }).toPass();
  await expect(stage(page)).toHaveAttribute("data-view", /live|flat/);
  test.skip((await stage(page).getAttribute("data-view")) !== "live", "no graphics card");
});

test("the intro leaves the name on the page, plays on the way back home, and stays away from links to a section", async ({ page }) => {
  const intro = page.locator(".intro");
  await page.reload();
  await expect(intro).toHaveAttribute("data-on");
  // A browser that folds a bar away changes the size of the window. That is no reason to stop.
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: height + 33 });
  await page.waitForTimeout(700);
  await expect(page.locator(".intro:not([data-open]) canvas:not([hidden])")).toHaveCount(1);
  await expect(intro).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await expect(page.getByRole("link", { name: "View projects" })).toBeVisible();
  await page.goto("/about");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  await expect(intro).toHaveAttribute("data-on");
  await page.reload();
  await expect(intro).toHaveAttribute("data-on");
  await page.goto("/#contact");
  await page.reload();
  // Less time than the intro would take.
  await expect(intro).toHaveCount(0, { timeout: 2000 });
  await expect(page.locator("#contact")).toBeInViewport();
});

test("the intro plays after a reload from further down, and a touch of the wheel does not end it", async ({ page }) => {
  const intro = page.locator(".intro");
  await goTo(page, 0.76);
  await expect(stage(page)).toHaveAttribute("data-beat", "view");
  await page.reload();
  await expect(intro).toHaveAttribute("data-on");
  await page.waitForTimeout(900);
  await page.mouse.wheel(0, 3);
  // The keys of a screenshot.
  await page.keyboard.press("Meta+Shift+Digit5");
  await page.waitForTimeout(900);
  await expect(page.locator(".intro:not([data-open]) canvas:not([hidden])")).toHaveCount(1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(intro).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  // The page scrolls again, and a click ends the intro.
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await page.reload();
  await expect(intro).toHaveAttribute("data-on");
  await page.waitForTimeout(800);
  await page.mouse.click(700, 300);
  await expect(intro).toHaveCount(0, { timeout: 1000 });
});

test("the dust of the intro shows on a screen that converts colours", async ({ page }) => {
  await page.reload();
  await expect(page.locator(".intro")).toHaveAttribute("data-on");
  const { width, height } = page.viewportSize()!;
  // Above the name: before it is written only dust shines here.
  const above = { x: 0, y: height * 0.2, width, height: height * 0.12 };
  const lit = async () => {
    const shot = (await page.screenshot({ clip: above })).toString("base64");
    await expect(page.locator(".intro:not([data-open])")).toHaveCount(1);
    return page.evaluate(async (shot) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
      const pen = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      pen.drawImage(image, 0, 0);
      return pen.getImageData(0, 0, image.width, image.height).data.filter((value, i) => i % 4 === 1 && value > 80).length;
    }, shot);
  };
  await expect.poll(lit, { intervals: [100], timeout: 3000 }).toBeGreaterThan(500);
});

test("time in which nobody sees the page does not count against the intro", async ({ page }) => {
  // As if the address bar had prepared the page unseen, with scripts that take longer than the intro waits for them.
  await page.addInitScript(() => Object.defineProperty(document, "hidden", { value: true, configurable: true }));
  let release = () => {};
  const seen = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", (route) => seen.then(() => route.continue()));
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator(".intro")).toHaveCSS("visibility", "hidden", { timeout: 6000 });
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  release();
  await expect(page.locator(".intro")).toHaveAttribute("data-on");
  await expect(page.locator(".intro")).toHaveCSS("opacity", "1");
  await expect(page.locator(".intro")).toHaveCount(0, { timeout: 10_000 });
});

test("a rest before the first scroll is not taken for a slow device", async ({ page }) => {
  await page.waitForTimeout(800);
  await page.mouse.wheel(0, 260);
  await page.waitForTimeout(1500);
  await expect(stage(page)).toHaveAttribute("data-view", "live");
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

test("a mouse further down the page does not wake the glasses", async ({ page }) => {
  await page.locator("#contact").evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  // The film still goes to its end, so its links are out of the way of the Tab key.
  await expect(stage(page)).toHaveAttribute("data-beat", "on");
  await page.waitForTimeout(500);
  const drawn = await page.locator(".film canvas").evaluateHandle((canvas: HTMLCanvasElement) => {
    const gl = canvas.getContext("webgl2")!;
    const draw = gl.drawElements.bind(gl);
    const count = { times: 0 };
    gl.drawElements = (...what) => {
      count.times++;
      draw(...what);
    };
    return count;
  });
  await page.mouse.move(300, 300);
  await page.mouse.move(900, 500, { steps: 20 });
  await page.waitForTimeout(500);
  expect(await drawn.evaluate(({ times }) => times)).toBe(0);
});

test("the year on GitHub stands there as a city, and names the day that is pointed at", async ({ page }) => {
  await page.goto("/about");
  const city = page.locator(".city");
  await city.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(city).toHaveAttribute("data-ready");
  await page.waitForTimeout(3000);
  const { x, y, width, height } = (await city.locator("canvas").boundingBox())!;
  await page.mouse.move(x + width / 2, y + height * 0.62);
  await page.mouse.move(x + width / 2 + 2, y + height * 0.62);
  await expect(city.locator("figcaption")).toHaveText(/^(No|\d+) contributions? on \d+ \w+ \d{4}$/);
  // It turns under the pointer, and the page stays where it is.
  const before = await city.locator("canvas").screenshot();
  await page.mouse.down();
  await page.mouse.move(x + width / 2 - 200, y + height * 0.62, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(600);
  expect((await city.locator("canvas").screenshot()).equals(before)).toBe(false);
});

test("the architecture stands there as a model, and its blocks can be pressed", async ({ page }) => {
  await page.goto("/architecture");
  const { id, journeys } = systems[0];
  const system = page.locator(`#${id} .system`);
  const model = system.locator(".system-stage");
  await model.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(model).toHaveAttribute("data-ready");
  await page.waitForTimeout(2500);
  const step = journeys[0].steps[3];
  const block = model.locator(`[data-part="${step.at}"]`);
  const here = async () => (await block.boundingBox())!;
  const before = await here();
  await block.click();
  await expect(system.getByText(step.text, { exact: true })).toBeVisible();
  // Dragged, the model turns, and the buttons go with their blocks.
  const { x, y, width } = (await model.boundingBox())!;
  await page.mouse.move(x + width / 2, y + 30);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 160, y + 30, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(1500);
  expect(Math.abs((await here()).x - before.x)).toBeGreaterThan(15);
});

test.describe("by touch", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("a tap on the city names the day", async ({ page }) => {
    await page.goto("/about");
    const city = page.locator(".city");
    await city.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(city).toHaveAttribute("data-ready");
    await page.waitForTimeout(3000);
    const { x, y, width, height } = (await city.locator("canvas").boundingBox())!;
    await page.touchscreen.tap(x + width / 2, y + height * 0.62);
    await expect(city.locator("figcaption")).toHaveText(/^(No|\d+) contributions? on \d+ \w+ \d{4}$/);
  });
});

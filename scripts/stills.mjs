// Redraws every picture made from the 3D scene: the hero without WebGL or motion, the glasses in the contact section,
// the share image and the touch icon. Run it after changing the hero, with the site running: node scripts/stills.mjs [url]
import { chromium } from "@playwright/test";
import sharp from "sharp";

const url = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])],
});

/** One frame of the hero at scroll progress `at`, without the words. `turn` drags the glasses by that many pixels. */
async function frame({ width, height, at, turn, clip, theme = "dark" }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await page.addInitScript((name) => localStorage.setItem("theme", name), theme);
  await page.goto(url);
  await page.waitForSelector('[data-stage][data-view="live"]');
  await page.addStyleTag({ content: ".site-head, .hero-copy, .cap, nextjs-portal { display: none !important }" });
  await page.evaluate((p) => {
    const track = document.querySelector(".hero");
    scrollTo(0, p * (track.offsetHeight - 2 * innerHeight));
  }, at);
  await page.waitForTimeout(1500);
  if (turn) {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.down();
    await page.mouse.move(width / 2 + turn.x, height / 2 + turn.y, { steps: 12 });
    await page.waitForTimeout(900);
  }
  const png = await page.screenshot({ clip });
  await page.close();
  return sharp(png);
}

const phone = { width: 390, height: 844 };
const glasses = { width: 1800, height: 900, at: 0.33, turn: { x: -95, y: 40 }, clip: { x: 300, y: 125, width: 1200, height: 600 } };

await Promise.all([
  frame({ width: 1440, height: 900, at: 0.76 }).then((image) => image.resize(2400).avif({ quality: 55 }).toFile("public/hero/film-wide.avif")),
  frame({ ...phone, at: 0.69 }).then((image) => image.avif({ quality: 55 }).toFile("public/hero/film-left.avif")),
  frame({ ...phone, at: 0.8 }).then((image) => image.avif({ quality: 55 }).toFile("public/hero/film-right.avif")),
  frame({ ...glasses, theme: "light" }).then((image) => image.resize(2000).avif({ quality: 60 }).toFile("public/hero/glasses-day.avif")),
  frame(glasses).then(async (image) => {
    const pair = await image.resize(2000).png().toBuffer();
    await sharp(pair).avif({ quality: 60 }).toFile("public/hero/glasses.avif");
    const square = await sharp(pair).extract({ left: 424, top: 0, width: 1500, height: 1000 }).extend({ top: 215, bottom: 285, background: "#0a0b0d" }).png().toBuffer();
    await sharp(square).resize(180, 180).png().toFile("app/apple-icon.png");
  }),
  (async () => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
    await page.goto(url);
    await page.waitForSelector('[data-stage][data-view="live"]');
    // In a link preview the name is the title.
    await page.addStyleTag({
      content: ".site-head, .hero-actions, nextjs-portal { display: none !important }",
    });
    await page.waitForTimeout(800);
    await sharp(await page.screenshot()).resize(1200, 630).png({ palette: true, quality: 92 }).toFile("app/opengraph-image.png");
  })(),
]);
await browser.close();

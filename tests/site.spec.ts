import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { certificate, offers, person, projects, proofUrl, repoUrl, sections, skillLayers } from "../lib/content";

const indexButton = (page: Page) => page.getByRole("button", { name: /^Index/ });
const openIndex = async (page: Page) => {
  await page.goto("/");
  await indexButton(page).click();
  const index = page.getByRole("dialog", { name: "Index" });
  await expect(index).toBeVisible();
  return index;
};
/** A link has done its job when the heading is in the upper part of the screen, clear of the floating bar. */
const hasLanded = (section: Locator) =>
  section.evaluate((el) => {
    const { top } = el.querySelector("h2")!.getBoundingClientRect();
    return top > document.querySelector(".site-head")!.getBoundingClientRect().bottom && top < innerHeight * 0.35;
  });
/** Browsers take no clicks while a view transition is running. */
const settled = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition")))).toBe(false);

test.describe("index", () => {
  test("opens, takes focus, and gives it back on Escape", async ({ page }) => {
    const index = await openIndex(page);
    await expect(index.getByRole("link")).toHaveCount(sections.length);
    await expect(index.getByRole("link", { name: /^1\s*About/ })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(index).toBeHidden();
    await expect(indexButton(page)).toBeFocused();
  });

  test("arrow keys, Home and End move through the list and wrap round", async ({ page }) => {
    const index = await openIndex(page);
    for (const [key, at] of [["ArrowDown", 1], ["End", 7], ["ArrowDown", 0], ["ArrowUp", 7], ["Home", 0]] as const) {
      await page.keyboard.press(key);
      await expect(index.getByRole("link").nth(at)).toBeFocused();
    }
  });

  for (const [i, section] of sections.entries()) {
    test(`number ${i + 1} jumps to ${section.title}`, async ({ page }) => {
      const index = await openIndex(page);
      await page.keyboard.press(String(i + 1));
      await expect(index).toBeHidden();
      await expect(page).toHaveURL(new RegExp(`#${section.id}$`));
      await expect(page.locator(`#${section.id}`)).toBeFocused();
      await expect.poll(() => hasLanded(page.locator(`#${section.id}`)), { message: section.id }).toBe(true);
      await expect(indexButton(page)).toHaveAccessibleName(`Index ${i + 1}, now at ${section.title}`);
    });
  }
});

test("the main link goes to the work, every time it is followed", async ({ page }) => {
  await page.goto("/");
  for (let visit = 0; visit < 2; visit++) {
    await page.getByRole("link", { name: "View projects" }).click();
    await expect(page).toHaveURL(/#work$/);
    await expect.poll(() => hasLanded(page.locator("#work"))).toBe(true);
    await settled(page);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator("[data-stage]")).toHaveAttribute("data-beat", "rest");
  }
});

test.describe("selected work", () => {
  /** Middle of the lens, in shares of the picture under it. */
  const lensAt = (article: Locator) =>
    article.evaluate((el) => {
      const [sheet, lens] = ["sheet", "lens"].map((part) => el.querySelector(`[data-part=${part}]`)!.getBoundingClientRect());
      return { x: (lens.x + lens.width / 2 - sheet.x) / sheet.width, y: (lens.y + lens.height / 2 - sheet.y) / sheet.height };
    });
  const isAt = async (article: Locator, spot: { x: number; y: number }) =>
    expect.poll(async () => { const at = await lensAt(article); return Math.hypot(at.x - spot.x, at.y - spot.y); }).toBeLessThan(0.01);

  for (const project of projects) {
    test(`each caption of ${project.name} moves the lens, and the lines it talks about are inside`, async ({ page }) => {
      await page.goto("/");
      const article = page.locator(`#${project.id}`);
      for (const [i, spot] of project.spots.entries()) {
        const button = article.getByRole("button", { name: spot.title });
        await button.click();
        await expect(button).toHaveAttribute("aria-pressed", "true");
        await isAt(article, spot);
        const outside = await article.evaluate((el, i) => {
          const lens = el.querySelector("[data-part=lens]")!.getBoundingClientRect();
          const lines = [...el.querySelectorAll("pre")[i].querySelectorAll("[data-key]")].map((line) => line.getBoundingClientRect());
          return lines.filter((line) => line.top < lens.top || line.bottom > lens.bottom).length / lines.length;
        }, i);
        // A longer piece may start or end outside, but most of it has to be readable.
        expect(outside, spot.title).toBeLessThan(0.34);
      }
    });
  }

  test("the lens follows the pointer, names the nearest place, and goes back to it", async ({ page }) => {
    await page.goto("/");
    const { id, spots } = projects[1];
    const article = page.locator(`#${id}`);
    const plate = article.locator(".plate-window");
    await plate.scrollIntoViewIfNeeded();
    const box = (await plate.boundingBox())!;
    const near = { x: spots[2].x - 0.06, y: spots[2].y + 0.05 };
    await page.mouse.move(box.x + near.x * box.width, box.y + near.y * box.height, { steps: 5 });
    await isAt(article, near);
    await expect(article.getByRole("button", { name: spots[2].title })).toHaveAttribute("aria-pressed", "true");
    await page.mouse.move(box.x + box.width / 2, 2);
    await page.mouse.move(2, 2);
    await isAt(article, spots[2]);
  });

  test("case notes open from the keyboard, and every link leads to the right place", async ({ page }) => {
    await page.goto("/");
    for (const project of projects) {
      const article = page.getByRole("article", { name: project.name });
      const facts = article.getByRole("definition");
      await expect(facts.first()).toBeHidden();
      await article.locator("summary").focus();
      await page.keyboard.press("Enter");
      for (const { text } of project.notes) await expect(facts.getByText(text, { exact: true })).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(facts.first()).toBeHidden();
      const links = await article.getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      expect(links).toEqual([...project.spots.map((s) => proofUrl(project, s.file, s.lines)), ...(project.live ? [project.live] : []), repoUrl(project)]);
    }
  });
});

test("skills name the file that proves them, and show it on focus", async ({ page }) => {
  await page.goto("/");
  const table = page.getByRole("table", { name: /Skills/ });
  const skills = skillLayers.flatMap((layer) => layer.skills);
  await expect(table.getByRole("rowheader", { name: skills[0].name, exact: true })).toBeVisible();
  await expect(table.getByRole("link")).toHaveCount(skills.reduce((n, skill) => n + Object.keys(skill.seen).length, 0));
  const link = table.getByRole("link", { name: "Drizzle ORM in EventDeck: schema.ts" });
  await expect(link).toHaveAttribute("href", proofUrl(projects[2], "src/db/schema.ts"));
  await expect(link.locator(".proof-file")).toHaveCSS("opacity", "0");
  await link.focus();
  await expect(link.locator(".proof-file")).toHaveCSS("opacity", "1");
});

test("looking at a kind of work brings its projects into focus", async ({ page }) => {
  await page.goto("/");
  for (const offer of offers) {
    await page.locator(".offer").filter({ hasText: offer.title }).getByRole("link").first().focus();
    const sharp = await page.locator(".screens li").evaluateAll((all) => all.flatMap((li, i) => (li.hasAttribute("data-on") ? [i] : [])));
    expect(sharp).toEqual(projects.flatMap((p, i) => (offer.seenIn.includes(p.id) ? [i] : [])));
  }
});

test("the certificate is there to read, without the register number", async ({ page }) => {
  await page.goto("/");
  const proof = page.locator("#proof");
  await expect(proof.getByRole("img", { name: new RegExp(certificate.title) })).toBeAttached();
  await expect(proof.getByText(certificate.quote)).toBeAttached();
  expect((await page.request.get((await proof.getByRole("link", { name: "Open it full size" }).getAttribute("href"))!)).ok()).toBe(true);
  expect(await page.content()).not.toMatch(/RA\d{6,}/);
});

test("the letter becomes an email, and the address can be copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const written = async () => new URL((await page.getByRole("link", { name: "Open as an email" }).getAttribute("href"))!);
  expect((await written()).pathname).toBe(person.email);
  await page.getByLabel("Your name").fill("Priya");
  await page.getByLabel("Your company").fill("R&D Labs");
  await page.getByLabel("What it is about").selectOption("an internship");
  await expect.poll(async () => (await written()).searchParams.get("subject")).toBe("Internship at R&D Labs");
  expect((await written()).searchParams.get("body")).toContain("I'm Priya from R&D Labs. I'd like to talk to you about an internship.");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(person.email);
});

test.describe("when there is no 3D", () => {
  const goTo = (page: Page, p: number) =>
    page.evaluate((p) => {
      const track = document.querySelector<HTMLElement>(".hero")!;
      scrollTo({ top: p * (track.offsetHeight - 2 * innerHeight), behavior: "instant" });
    }, p);

  test("without WebGL the same story is told by stills", async ({ page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return type.startsWith("webgl") ? null : Reflect.apply(getContext, this, [type, ...rest]);
      } as typeof getContext;
    });
    await page.goto("/");
    await expect(page.locator('[data-stage][data-view="flat"]')).toBeVisible();
    await expect(page.locator(".flat")).toBeHidden();
    await goTo(page, 0.78);
    const picture = page.locator(".flat .film-wide");
    await expect(picture).toHaveCSS("opacity", "1");
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator(".cap-left")).toHaveCSS("opacity", "1");
    await expect(page.getByText("Drag to turn the glasses.")).toBeHidden();
  });

  test("a 3D file that fails to load does not take the page with it", async ({ page }) => {
    await page.addInitScript(() => {
      // Test machines often have no GPU. Pass for one, so the scene is asked for.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
        return Reflect.apply(getContext, this, [type, { ...options, failIfMajorPerformanceCaveat: false }]);
      } as typeof getContext;
      WebGL2RenderingContext.prototype.getParameter = () => "Test GPU";
    });
    let refused = 0;
    await page.goto("/", { waitUntil: "commit" });
    await page.waitForLoadState("load");
    await page.route("**/_next/static/chunks/**", (route) => {
      refused++;
      return route.abort();
    });
    await expect(page.locator('[data-stage][data-view="flat"]')).toBeVisible();
    expect(refused).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(person.name);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("every section and project can still be read", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(person.name);
    await expect(page.locator(".both img").first()).toBeVisible();
    for (const section of sections) await expect(page.locator(`#${section.id}-title`)).toBeVisible();
    for (const project of projects) {
      await expect(page.getByRole("heading", { name: project.name, exact: true })).toBeVisible();
      for (const spot of project.spots) await expect(page.getByText(spot.text)).toBeVisible();
    }
    await expect(indexButton(page)).toBeHidden();
    await expect(page.getByRole("link", { name: "Open as an email" })).toHaveAttribute("href", new RegExp(`^mailto:${person.email}`));
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the first screen holds still, and no 3D is fetched", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-stage]")).toHaveCSS("position", "relative");
    await expect(page.locator(".both img").first()).toBeVisible();
    await page.locator("#about").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2000);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-stage]")).toHaveAttribute("data-beat", "rest");
    await expect(page.locator("#skills-title")).toHaveCSS("animation-name", "none");
  });
});

test("only confirmed links and claims are on the page", async ({ page }) => {
  await page.goto("/");
  const links = await page.getByRole("link", { includeHidden: true }).evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
  const pinned = projects.map((p) => `${repoUrl(p)}/blob/${p.commit}/`);
  const external = new Set(links.filter((href) => href.startsWith("http") && !pinned.some((start) => href.startsWith(start))));
  expect([...external].sort()).toEqual([person.github, person.linkedin, ...projects.map(repoUrl), ...projects.flatMap((p) => p.live ?? [])].sort());
  expect(links.includes("/resume.pdf")).toBe(existsSync("public/resume.pdf"));
  expect(await page.content()).not.toMatch(/matheshwaran\.in(?!\w)|curiousbees\.srmist|testimonial|freelance/i);
});

test("search engines and link previews get what they need", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(`${person.name}, ${person.role}`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{80,160}/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute("href", /icon/);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data).toMatchObject({ "@type": "Person", name: person.name, sameAs: [person.github, person.linkedin] });
  expect(data.knowsAbout).toContain("Next.js");
});

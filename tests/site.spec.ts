import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { systems } from "../lib/architecture";
import { categories, certificate, cloudCertificate, menu, offers, person, projects, proofUrl, repoUrl, site, skillLayers } from "../lib/content";
import { resources, slug } from "../lib/resources";
import { tools } from "../lib/tools";

/** A link has done its job when the heading is in the upper part of the screen, clear of the floating bar. */
const hasLanded = (section: Locator) =>
  section.evaluate((el) => {
    // A project's link leads to its card, which has the name in its middle.
    const { top } = (el.matches(".case-anchor") ? el.nextElementSibling! : el.querySelector("h2, h3")!).getBoundingClientRect();
    return top > document.querySelector(".site-head")!.getBoundingClientRect().bottom && top < innerHeight * 0.35;
  });
/** Browsers take no clicks while a view transition is running. */
const settled = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition")))).toBe(false);

test("a link to a section puts its heading clear of the bar", async ({ page }) => {
  for (const [path, ids] of [["/", ["what-i-do", "contact"]], ["/about", ["skills", "certificates", "away"]], ["/projects", [...projects.map(({ id }) => id), "build"]], ["/architecture", systems.map(({ id }) => id)]] as const) {
    for (const id of ids) {
      await page.goto(`/resources`);
      await page.goto(`${path}#${id}`);
      await expect.poll(() => hasLanded(page.locator(`#${id}`)), { message: id }).toBe(true);
    }
  }
});

test("the home page leads on to the projects and to About, and repeats neither", async ({ page }) => {
  for (const [name, path] of [["View projects", "/projects"], ["See my projects", "/projects"], ["More about me", "/about"]]) {
    await page.goto("/");
    await page.getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  }
  await page.goto("/");
  await expect(page.locator("main > section[id]")).toHaveCount(6);
  await expect(page.getByRole("article")).toHaveCount(0);
});

test.describe("projects", () => {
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
      await page.goto("/projects");
      const article = page.getByRole("article", { name: project.name });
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
    await page.goto("/projects");
    const { name, spots } = projects[1];
    const article = page.getByRole("article", { name });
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

  test("the story opens from the keyboard, and every link leads to the right place", async ({ page }) => {
    await page.goto("/projects");
    for (const project of projects) {
      const article = page.getByRole("article", { name: project.name });
      const story = page.getByRole("dialog", { name: project.name });
      const open = article.getByRole("button", { name: `The story of ${project.name}` });
      const proofs = project.spots.map((s) => proofUrl(project, s.file, s.lines));
      const hrefs = (place: Locator) => place.locator("a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      await expect(story).toBeHidden();
      await open.focus();
      await page.keyboard.press("Enter");
      for (const { text } of project.notes) await expect(story.getByRole("definition").getByText(text, { exact: true })).toBeVisible();
      expect(await hrefs(story)).toEqual(proofs);
      await page.keyboard.press("Escape");
      await expect(story).toBeHidden();
      await expect(open).toBeFocused();
      const drawn = systems.some(({ id }) => id === project.id) ? [`/architecture#${project.id}`] : [];
      expect(await hrefs(article)).toEqual([...(project.live ? [project.live] : []), repoUrl(project), ...drawn, ...proofs]);
    }
  });
});

test("skills name the file that proves them, and show it on focus", async ({ page }) => {
  await page.goto("/about");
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
  await page.goto("/projects");
  for (const offer of offers) {
    await page.locator(".offer").filter({ hasText: offer.title }).getByRole("link").first().focus();
    const sharp = await page.locator(".screens li").evaluateAll((all) => all.flatMap((li, i) => (li.hasAttribute("data-on") ? [i] : [])));
    expect(sharp).toEqual(projects.flatMap((p, i) => (offer.seenIn.includes(p.id) ? [i] : [])));
  }
});

test("the certificates are there to read, without their numbers", async ({ page }) => {
  await page.goto("/about");
  const section = page.locator("#certificates");
  for (const { title, quote } of [certificate, cloudCertificate]) {
    await expect(section.getByRole("img", { name: new RegExp(`^${title}`) })).toBeAttached();
    await expect(section.getByText(quote)).toBeAttached();
    expect((await page.request.get((await section.getByRole("link", { name: `Open the ${title} full size` }).getAttribute("href"))!)).ok()).toBe(true);
  }
  // Register numbers and certificate ids are long rows of letters and digits.
  expect(await section.innerText()).not.toMatch(/\b(?=\w*\d)\w{9,}\b/);
});

test("contact links stand in About and at the foot of the page", async ({ page }) => {
  await page.goto("/about");
  for (const place of [page.locator("#about"), page.locator(".foot")]) {
    for (const [name, href] of [[new RegExp(`^(Email|${person.email})$`), `mailto:${person.email}`], ["LinkedIn", person.linkedin], ["GitHub", person.github], ["Instagram", person.instagram], ["Threads", person.threads]] as const) {
      await expect(place.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  }
});

test("every link to a place on a page finds it there", async ({ page }) => {
  const places = new Set<string>();
  const pages = menu.map(({ href }) => href.split("#")[0]);
  for (const href of pages) {
    await page.goto(href);
    for (const place of await page.locator('a[href*="#"]:not([href^="http"])').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).pathname + (a as HTMLAnchorElement).hash))) places.add(place);
  }
  expect(places.size).toBeGreaterThan(10);
  const dead: string[] = [];
  for (const href of pages) {
    await page.goto(href);
    for (const place of places) {
      const [path, id] = place.split("#");
      if (path === href && !(await page.locator(`[id="${id}"]`).count())) dead.push(place);
    }
  }
  expect(dead).toEqual([]);
  expect([...places].filter((place) => !pages.includes(place.split("#")[0]))).toEqual([]);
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
    // The 3D is only asked for after the intro, which Escape ends.
    await page.locator(".intro[data-on]").waitFor();
    await page.waitForTimeout(700);
    await page.keyboard.press("Escape");
    await expect(page.locator('[data-stage][data-view="flat"]')).toBeVisible();
    expect(refused).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(person.name);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("everything can still be read", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(person.name);
    await expect(page.locator(".both img").first()).toBeVisible();
    await expect(page.locator("#what-i-do-title")).toBeVisible();
    // The window needs scripts. The link opens the PDF.
    await expect(page.locator(".site-resume")).toHaveAttribute("href", "/resume.pdf");
    await expect(page.getByRole("link", { name: "Open as an email" })).toHaveAttribute("href", new RegExp(`^mailto:${person.email}`));
    await page.goto("/projects");
    await expect(page.locator("#build-title")).toBeVisible();
    for (const project of projects) {
      await expect(page.getByRole("heading", { name: project.name, exact: true })).toBeVisible();
      for (const spot of project.spots) await expect(page.getByText(spot.text)).toBeVisible();
    }
    await page.goto("/architecture");
    for (const { text } of systems.flatMap(({ journeys }) => journeys.flatMap(({ steps }) => steps))) await expect(page.getByText(text, { exact: true })).toBeVisible();
    await page.goto("/about");
    await expect(page.locator(".city svg")).toBeVisible();
    await expect(page.locator(".tools li")).toHaveCount(tools.length);
    for (const id of ["skills", "certificates", "away"]) await expect(page.locator(`#${id}-title`)).toBeVisible();
  });

  test("the resources are all there", async ({ page }) => {
    await page.goto("/resources");
    await expect(page.locator(".shelves li:visible")).toHaveCount(resources.flatMap(({ items }) => items).length);
    await expect(page.getByRole("searchbox")).toBeHidden();
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the first screen holds still, and no 3D is fetched", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-stage]")).toHaveCSS("position", "relative");
    await expect(page.locator(".both img").first()).toBeVisible();
    await page.locator("#what-i-do").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2000);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-stage]")).toHaveAttribute("data-beat", "rest");
    await expect(page.locator(".statement span span").last()).toHaveCSS("animation-name", "none");
    await page.goto("/about");
    await expect(page.locator("#skills-title")).toHaveCSS("animation-name", "none");
  });
});

test("only confirmed links and claims are on the pages", async ({ page }) => {
  const links: string[] = [];
  for (const path of ["/", "/about", "/projects", "/architecture"]) {
    await page.goto(path);
    links.push(...(await page.getByRole("link", { includeHidden: true }).evaluateAll((all) => all.map((a) => a.getAttribute("href")!))));
    expect(await page.content()).not.toMatch(/curiousbees\.srmist|testimonial/i);
  }
  const pinned = projects.map((p) => `${repoUrl(p)}/blob/${p.commit}/`);
  const external = new Set(links.filter((href) => href.startsWith("http") && !pinned.some((start) => href.startsWith(start))));
  expect([...external].sort()).toEqual([person.github, person.linkedin, person.instagram, person.threads, ...projects.map(repoUrl), ...projects.flatMap((p) => p.live ?? [])].sort());
});

test.describe("the resume", () => {
  test("opens from the menu bar on every page, with the PDF to download below it", async ({ page }) => {
    const response = await page.request.get("/resume.pdf");
    expect(response.headers()["content-type"]).toContain("application/pdf");
    // Phones and some browsers pay no attention to a link's own wish to download. They do what the answer says.
    const answer = await page.request.get("/resume/download");
    expect(answer.headers()["content-disposition"]).toBe(`attachment; filename="${person.resumeFile}"`);
    // Named as a PDF, Safari on an iPhone opens it instead of saving it.
    expect(answer.headers()["content-type"]).toBe("application/octet-stream");
    expect((await answer.body()).equals(await response.body())).toBe(true);
    for (const { href } of menu) {
      await page.goto(href);
      const link = page.locator(".site-resume");
      await link.click();
      const dialog = page.getByRole("dialog", { name: "RESUME" });
      const sheet = dialog.getByRole("img", { name: /^Resume of/ });
      await expect(sheet).toBeVisible();
      // Drawn from the PDF that can be downloaded, not from an older one.
      await expect(sheet).toHaveAttribute("src", `/resume/${createHash("sha256").update(await response.body()).digest("hex").slice(0, 8)}.avif`);
      await expect.poll(() => sheet.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2200);
      const download = dialog.getByRole("link", { name: "Download PDF" });
      const [file] = await Promise.all([page.waitForEvent("download"), download.click()]);
      expect(file.suggestedFilename()).toBe(person.resumeFile);
      await expect(dialog.getByRole("link", { name: "Open PDF" })).toHaveAttribute("href", "/resume.pdf");
      expect((await download.boundingBox())!.y).toBeGreaterThanOrEqual((await dialog.locator(".resume-stage").boundingBox())!.y + (await dialog.locator(".resume-stage").boundingBox())!.height);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(link).toBeFocused();
      expect(page.url().endsWith(href)).toBe(true);
    }
  });

  test("the lens goes to the part that is asked for, and the sheet comes close enough to read", async ({ page }) => {
    await page.goto("/resources");
    const dialog = page.getByRole("dialog", { name: "RESUME" });
    // "Close" comes to lie under the pointer, and the second click must not reach it.
    await page.locator(".site-resume").dblclick();
    await page.waitForTimeout(600);
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.waitForTimeout(600);
    await page.keyboard.press("Enter");
    await expect(dialog).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
    const lens = dialog.locator("[data-part=lens]");
    const sheet = dialog.locator(".resume-paper");
    const lensAt = async () => {
      const [a, b] = [(await lens.boundingBox())!, (await sheet.boundingBox())!];
      return (a.y + a.height / 2 - b.y) / b.height;
    };
    await dialog.getByRole("button", { name: "Education" }).click();
    await expect(dialog.getByRole("button", { name: "Education" })).toHaveAttribute("aria-pressed", "true");
    await page.mouse.move(2, 450);
    await expect.poll(lensAt).toBeCloseTo(0.79, 1);
    // Not its box on the screen, because the sheet leans after the pointer.
    const width = () => sheet.evaluate((el: HTMLElement) => el.offsetWidth);
    const small = await width();
    await dialog.getByRole("button", { name: "Read it large" }).click();
    await expect.poll(width).toBeGreaterThan(small * 1.5);
    await settled(page);
    await dialog.getByRole("button", { name: "Experience" }).click();
    await expect.poll(async () => { const [a, b] = [(await sheet.boundingBox())!, (await dialog.locator(".resume-stage").boundingBox())!]; return (b.y - a.y) / a.height; }).toBeCloseTo(0.2, 1);
    // A click on the sheet takes it back.
    await sheet.click({ position: { x: 300, y: 400 } });
    await expect.poll(width).toBe(small);
    await settled(page);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
  });

  test("a click with a key held still opens the PDF in a tab of its own", async ({ page, context }) => {
    await page.goto("/about");
    const [tab] = await Promise.all([context.waitForEvent("page"), page.locator(".site-resume").click({ modifiers: ["ControlOrMeta"] })]);
    expect(tab).toBeTruthy();
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test("React keeps the page the server sent, instead of building it again", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["/", "/about", "/projects", "/architecture", "/resources"]) {
    await page.goto(path);
    // The resume only opens in a window once React has taken over.
    await page.locator(".foot").getByRole("link", { name: "RESUME" }).click();
    await expect(page.getByRole("dialog", { name: "RESUME" })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("search engines and link previews get what they need", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(`${person.name}, ${person.role} | Portfolio`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^.{80,160}$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", site);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "max-image-preview:large");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`^${site}/opengraph-image`));
  const { "@graph": graph } = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(graph[0]).toMatchObject({ "@type": "WebSite", name: person.name, url: `${site}/` });
  expect(graph[1]).toMatchObject({ "@type": "ProfilePage", mainEntity: { "@type": "Person", name: person.name, sameAs: [person.github, person.linkedin, person.instagram, person.threads] } });
  expect(graph[1].mainEntity.knowsAbout).toContain("Next.js");
});

test("crawlers find the page, its pictures and an icon", async ({ request }) => {
  const read = async (path: string) => {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    return response.text();
  };
  const robots = await read("/robots.txt");
  expect(robots).toContain("Allow: /");
  expect(robots).not.toContain("Disallow");
  expect(robots).toContain(`Sitemap: ${site}/sitemap.xml`);
  const sitemap = await read("/sitemap.xml");
  expect(sitemap).toContain(`<loc>${site}/</loc>`);
  for (const page of ["about", "projects", "architecture", "resources"]) expect(sitemap).toContain(`<loc>${site}/${page}</loc>`);
  const pictures = [...sitemap.matchAll(/<image:loc>(.+?)<\/image:loc>/g)].map(([, src]) => src);
  expect(pictures).toHaveLength(2);
  for (const src of [...pictures.map((src) => src.replace(site, "")), "/favicon.ico"]) await read(src);
});

test("the menu leads to every page from every page, and marks where the visitor is", async ({ page }) => {
  const bar = page.getByRole("navigation", { name: "Main" });
  for (const start of menu) {
    for (const { title, href } of menu) {
      await page.goto(start.href);
      await bar.getByRole("link", { name: title }).click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      await expect(bar.locator("[aria-current]")).toHaveText([title]);
    }
  }
  await expect(page.locator(".foot").getByRole("navigation").getByRole("link")).toContainText([...menu.map(({ title }) => title), "RESUME"]);
});

for (const path of ["about", "projects", "architecture"])
  test(`the ${path} page has its own title and preview`, async ({ page }) => {
    await page.goto(`/${path}`);
    await expect(page).toHaveTitle(new RegExp(`^${path} \\| ${person.name}$`, "i"));
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^.{80,160}$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${site}/${path}`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`^${site}/opengraph-image`));
  });

test("the list beside the About page leads to each part and marks the one being read", async ({ page }) => {
  await page.goto("/about");
  const rail = page.getByRole("navigation", { name: "On this page" });
  for (const id of ["toolkit", "experience", "github", "education"]) {
    await rail.getByRole("link", { name: id }).click();
    await expect.poll(() => hasLanded(page.locator(`#${id}`)), { message: id }).toBe(true);
    await expect(rail.locator("[aria-current]")).toHaveText(new RegExp(id, "i"));
    await settled(page);
  }
  // These two have the whole width, and the list stays behind.
  for (const id of ["skills", "certificates"]) {
    await rail.getByRole("link", { name: id }).click();
    await expect.poll(() => hasLanded(page.locator(`#${id}`)), { message: id }).toBe(true);
    await settled(page);
  }
});

test("the projects page shows every category that has a project, and nothing else", async ({ page }) => {
  await page.goto("/projects");
  const filled = categories.filter((category) => category.projects.length);
  await expect(page.locator(".category")).toHaveCount(filled.length);
  for (const { name, projects: shown } of filled) {
    const articles = page.getByRole("region", { name, exact: true }).getByRole("article");
    await expect(articles.getByRole("heading", { level: 3 })).toHaveText(shown.map((project) => project.name));
  }
});

test("light and dark: the choice holds on every page and after a reload", async ({ page }) => {
  const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto("/about");
  const dark = await ground();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect.poll(ground).not.toBe(dark);
  const light = await ground();
  await settled(page);
  await page.reload();
  expect(await ground()).toBe(light);
  await page.goto("/projects");
  expect(await ground()).toBe(light);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect.poll(ground).toBe(dark);
});

test("a journey can be walked step by step, by its parts, and by itself", async ({ page }) => {
  await page.goto("/architecture");
  const { id, journeys } = systems[0];
  const system = page.locator(`#${id} .system`);
  const { name, steps } = journeys[1];
  await system.getByRole("button", { name, exact: true }).click();
  for (const step of [steps[2], steps[0]]) {
    await system.getByRole("button", { name: step.title }).click();
    await expect(system.getByText(step.text, { exact: true })).toBeVisible();
    await expect(system.locator("[aria-current=step]")).toHaveText(step.at);
  }
  // A part of this journey is walked to. One that is not in it opens a journey it is in.
  await system.locator(`[data-part="${steps[3].at}"]`).click();
  await expect(system.getByText(steps[3].text, { exact: true })).toBeVisible();
  await system.locator('[data-part="Door scanner"]').click();
  await expect(system.getByRole("button", { name: journeys[2].name, exact: true })).toHaveAttribute("aria-pressed", "true");
  await system.getByRole("button", { name, exact: true }).click();
  await system.getByRole("button", { name: "Play the journey" }).click();
  await expect(system.getByText(steps[1].text, { exact: true })).toBeVisible({ timeout: 8000 });
  await system.getByRole("button", { name: "Pause" }).click();
  await expect(system.getByRole("button", { name: "Play the journey" })).toBeVisible();
});

test.describe("resources", () => {
  const all = resources.flatMap(({ items }) => items);

  test("each one is listed once, with its link and a picture", async ({ page }) => {
    expect(new Set(all.map(({ href }) => href)).size).toBe(all.length);
    expect(all.filter(({ name }) => !existsSync(`public/resources/${slug(name)}.avif`))).toEqual([]);
    await page.goto("/resources");
    await expect(page).toHaveTitle(`Resources | ${person.name}`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${site}/resources`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`^${site}/opengraph-image`));
    expect(await page.locator(".shelves a").evaluateAll((links) => links.map((a) => a.getAttribute("href")))).toEqual(all.map(({ href }) => href));
  });

  test("a group opens in full, and a search looks through all of them", async ({ page }) => {
    await page.goto("/resources");
    const cards = page.locator(".shelves li:visible");
    const { group, items } = resources[1];
    await expect(cards).toHaveCount(3 * resources.length);
    await page.getByRole("button", { name: `See all ${items.length} in ${group}` }).click();
    await expect(cards).toHaveCount(items.length);
    await expect(page.getByRole("button", { name: group, exact: true })).toHaveAttribute("aria-pressed", "true");
    // Searching leaves the group.
    await page.getByRole("searchbox").fill("fontshare FREE");
    await expect(cards).toHaveCount(1);
    await expect(page.getByRole("status")).toHaveText("1 found");
    await page.getByRole("searchbox").fill("can't unsee");
    await expect(cards).toHaveCount(1);
    await page.getByRole("searchbox").fill("no such thing");
    await expect(page.getByRole("status")).toHaveText("Nothing found for “no such thing”");
    await page.getByRole("button", { name: "All", exact: true }).click();
    await expect(cards).toHaveCount(3 * resources.length);
  });
});

test("a wrong address leads back to the home page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await page.getByRole("link", { name: "Go to the home page" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(person.name);
});

import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { categories, certificate, menu, offers, person, projects, proofUrl, repoUrl, sections, site, skillLayers } from "../lib/content";
import { resources, slug } from "../lib/resources";
import { tools } from "../lib/tools";

/** A link has done its job when the heading is in the upper part of the screen, clear of the floating bar. */
const hasLanded = (section: Locator) =>
  section.evaluate((el) => {
    const { top } = el.querySelector("h2")!.getBoundingClientRect();
    return top > document.querySelector(".site-head")!.getBoundingClientRect().bottom && top < innerHeight * 0.35;
  });
/** Browsers take no clicks while a view transition is running. */
const settled = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition")))).toBe(false);

test("a link to a section puts its heading clear of the bar", async ({ page }) => {
  for (const { id } of sections) {
    await page.goto(`/resources`);
    await page.goto(`/#${id}`);
    await expect.poll(() => hasLanded(page.locator(`#${id}`)), { message: id }).toBe(true);
  }
});

test("the main link goes to the projects, every time it is followed", async ({ page }) => {
  await page.goto("/");
  for (let visit = 0; visit < 2; visit++) {
    await page.getByRole("link", { name: "View projects" }).click();
    await expect(page).toHaveURL(/#projects$/);
    await expect.poll(() => hasLanded(page.locator("#projects"))).toBe(true);
    await settled(page);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator("[data-stage]")).toHaveAttribute("data-beat", "rest");
  }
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

test("contact links stand beside the photo and at the foot of the page, and no link inside the page is dead", async ({ page }) => {
  await page.goto("/");
  for (const place of [page.locator("#about"), page.locator(".foot")]) {
    for (const [name, href] of [[new RegExp(`^(Email|${person.email})$`), `mailto:${person.email}`], ["LinkedIn", person.linkedin], ["GitHub", person.github], ["Instagram", person.instagram], ["Threads", person.threads]] as const) {
      await expect(place.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  }
  const dead = await page.locator('a[href^="#"], a[href^="/#"]').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).hash).filter((hash) => !document.querySelector(hash)));
  expect(dead).toEqual([]);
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
    // The 3D is only asked for after the intro, which any key ends.
    await page.locator(".intro[data-on]").waitFor();
    await page.keyboard.press("Shift");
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
    await expect(page.getByRole("button", { name: "View résumé" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Open as an email" })).toHaveAttribute("href", new RegExp(`^mailto:${person.email}`));
  });

  test("the other pages are all there", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator(".city svg")).toBeVisible();
    await expect(page.locator(".tools li")).toHaveCount(tools.flatMap(({ items }) => items).length);
    await page.goto("/projects");
    for (const { name } of projects) await expect(page.getByRole("article", { name })).toBeVisible();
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
  expect([...external].sort()).toEqual([person.github, person.linkedin, person.instagram, person.threads, ...projects.map(repoUrl), ...projects.flatMap((p) => p.live ?? [])].sort());
  expect(links.includes("/resume.pdf")).toBe(existsSync("public/resume.pdf"));
  expect(await page.content()).not.toMatch(/curiousbees\.srmist|testimonial/i);
});

test("the résumé PDF is downloadable and viewable in a dialog", async ({ page }) => {
  await page.goto("/");
  const response = await page.request.get("/resume.pdf");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/pdf");

  // From About, because the list around this button has a layout of its own that must not reach the window.
  const viewButton = page.locator("#about").getByRole("button", { name: "View résumé" });
  await viewButton.click();
  const dialog = page.getByRole("dialog", { name: "Résumé preview" });
  await expect(dialog).toBeVisible();
  const frame = dialog.locator('iframe[src^="/resume.pdf"]');
  await expect(frame).toBeVisible();
  expect((await frame.boundingBox())!.width).toBeGreaterThan(1000);
  await expect(dialog.getByRole("link", { name: "Download PDF" })).toHaveAttribute("download", person.resumeFile);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(viewButton).toBeFocused();
});

test("React keeps the page the server sent, instead of building it again", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["/", "/about", "/projects", "/resources"]) {
    await page.goto(path);
    // The résumé only opens in a window once React has taken over.
    await page.locator(".foot").getByRole("button", { name: "View résumé" }).click();
    await expect(page.getByRole("dialog", { name: "Résumé preview" })).toBeVisible();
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
  for (const page of ["about", "projects", "resources"]) expect(sitemap).toContain(`<loc>${site}/${page}</loc>`);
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
  await expect(page.locator(".foot").getByRole("navigation").getByRole("link")).toContainText(menu.map(({ title }) => title));
});

for (const path of ["about", "projects"])
  test(`the ${path} page has its own title, preview and no dead links`, async ({ page }) => {
    await page.goto(`/${path}`);
    await expect(page).toHaveTitle(new RegExp(`^${path} \\| ${person.name}$`, "i"));
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^.{80,160}$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${site}/${path}`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`^${site}/opengraph-image`));
    const hashes = await page.locator('main a[href*="#"]').evaluateAll((all) => all.map((a) => [a.getAttribute("href")!.startsWith("/#"), (a as HTMLAnchorElement).hash] as const));
    expect(await page.evaluate((all) => all.filter((hash) => !document.querySelector(hash)), hashes.filter(([away]) => !away).map(([, hash]) => hash))).toEqual([]);
    await page.goto("/");
    expect(await page.evaluate((all) => all.filter((hash) => !document.querySelector(hash)), hashes.filter(([away]) => away).map(([, hash]) => hash))).toEqual([]);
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
});

test("the projects page shows every category that has a project, and nothing else", async ({ page }) => {
  await page.goto("/projects");
  const filled = categories.filter((category) => category.projects.length);
  await expect(page.locator(".category")).toHaveCount(filled.length);
  for (const { name, projects: shown } of filled) {
    const category = page.getByRole("region", { name, exact: true });
    for (const project of shown) {
      const article = category.getByRole("article", { name: project.name });
      const links = await article.getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      expect(links).toEqual([...(project.live ? [project.live] : []), `/#${project.id}`, ...(project.repo ? [repoUrl({ repo: project.repo })] : [])]);
      const picture = article.getByRole("img");
      await picture.scrollIntoViewIfNeeded();
      await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
  }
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

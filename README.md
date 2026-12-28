# Matheshwaran R, portfolio

Four static pages, each with its own content: Home, About, Projects and Resources. The résumé opens over any of them. Next.js App Router, TypeScript and Tailwind CSS. React Three Fiber draws the glasses on the first screen and the city of GitHub contributions on the About page. The intro is plain WebGL, so it can start without waiting for a 3D library.

```bash
npm install
npm run dev
```

## Changing things

- **Facts and copy**: `lib/content.ts` holds the projects, skills, dates and links. The sentence on Home is in `app/page.tsx`, the About text in `app/about/page.tsx`, the line beside the portrait in `components/hero.tsx`.
- **Photo card and contact links**, in About and at the foot of the page: the photo is `public/about/card.avif`, 4:5. The links are the list in `components/channels.tsx`.
- **Menu**: `menu` in `lib/content.ts`, used by the bar and at the foot of every page.
- **A new project**: add it to its category in `categories`, `lib/content.ts`. A category is shown as soon as it has a project. It needs its two screens in `public/work` and its code in `content/code`, see below.
- **Tools** on the About page: `lib/tools.ts`.
- **GitHub year** on the About page: read from the public profile once a day. If GitHub does not answer, the page shows the year saved in `lib/contributions.json`.
- **Resources page**: `lib/resources.ts` holds the groups, links and descriptions. Each one needs a picture at `public/resources/<slug>.avif`, 800 by 500. The slug is the name in small letters, with a dash for everything that is not a letter or a number.
- **Résumé**: replace `public/resume.pdf`, run `node scripts/resume.mjs` on a Mac, and rebuild. The script draws the picture that `components/resume.tsx` shows under the lens. Without a picture of the current PDF, the "Résumé" links open the PDF itself. If the parts of the page move, change where the lens stops in `parts`, in the same file.
- **Site address**: `site` in `lib/content.ts`. The canonical URL, `robots.txt`, `sitemap.xml`, link previews and structured data all use it. It has to be the address visitors end up on, with `www`.
- **Search engines**: the title and description are in `app/layout.tsx`, the structured data in `app/page.tsx`. They say who the page is about, because several other people share the name.
- **Icon**: `app/icon.svg`. `app/favicon.ico` is the same drawing at 32, 48 and 96 pixels, for search engines and older browsers that do not take SVG. Change both together.
- **Away from keyboard**: K reads "Not decided yet" until you give it a `word` and `text` in `lib/content.ts`.
- **Code in the lenses**: `content/code/<project>.txt`, copied from each repository. `=== 0.42` starts a column whose marked lines sit at that height of the screen. `>>` goes before and after the marked lines, and `…` shows where something was left out. Links to code point at each project's `commit` in `lib/content.ts`, so when you copy newer code, update the commit and the line numbers with it.
- **Project screens**: `public/work/<project>-1200.avif` and `-2160.avif`, 16:10. They show sample data only.
- **Certificate**: the copies in `public/proof` have the register number covered and the signatures softened. Do not replace them with the original.

## Checks

```bash
npm run lint
npm test
```

`npm test` builds the site and runs the interaction tests against that build. On a new machine, run `npx playwright install chromium` first.

## How the first screen works

1. The portrait and the words come with the page. Nothing waits for 3D.
2. The intro lies over them for five and a half seconds: dust writes the name, the name comes down to its place, and the rest of the dust becomes the portrait. `lib/particles.ts` draws it, and the times at its top set the pace. `components/intro.tsx` decides when it plays: on every visit, on a reload from anywhere on the page and with "Home" in the menu, but not for links to a section, on the way back, with reduced motion or without a graphics card. A click, a tap, or a key such as Escape, Enter or Space ends it. Scrolling waits until it is over. The name is the page's own, from `lib/content.ts`. To switch it off, let `intro` start as `false` in `components/hero-film.tsx`.
3. Once the page has gone quiet, `components/film-scene.tsx` is fetched and lays the 3D glasses exactly over the ones in the photo. `lib/glasses.ts` holds their outline, their place in the photo and what happens at each point of the scroll.
4. If WebGL is missing, drawn in software, too slow or interrupted, pictures tell the same story.
5. With reduced motion or without JavaScript, the page shows the portrait and then those pictures, one below the other. The 3D code is never fetched.

The pictures, the share image and the touch icon are made from the 3D scene. After changing the portrait or the glasses, redraw them with the site running:

```bash
node scripts/stills.mjs http://localhost:3000
```

`three` stays on 0.182 for now: newer versions log a deprecation warning with the current React Three Fiber.

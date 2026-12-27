# Matheshwaran R, portfolio

One static page. Next.js App Router, TypeScript and Tailwind CSS. React Three Fiber draws the glasses on the first screen and nothing else.

```bash
npm install
npm run dev
```

## Changing things

- **Facts and copy**: `lib/content.ts` holds the projects, skills, dates and links. The About text is in `components/about.tsx`, the line beside the portrait in `components/hero.tsx`.
- **Résumé**: put the file at `public/resume.pdf` and rebuild. The link appears in the contact section by itself.
- **Site address**: set `NEXT_PUBLIC_SITE_URL` (for example `https://your-domain.com`) when building. Without it there is no canonical URL, and link previews look for the share image on `localhost` (Vercel fills in its own address).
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
2. Once the page has gone quiet, `components/film-scene.tsx` is fetched and lays the 3D glasses exactly over the ones in the photo. `lib/glasses.ts` holds their outline, their place in the photo and what happens at each point of the scroll.
3. If WebGL is missing, drawn in software, too slow or interrupted, pictures tell the same story.
4. With reduced motion or without JavaScript, the page shows the portrait and then those pictures, one below the other. The 3D code is never fetched.

The pictures, the share image and the touch icon are made from the 3D scene. After changing the portrait or the glasses, redraw them with the site running:

```bash
node scripts/stills.mjs http://localhost:3000
```

`three` stays on 0.182 for now: newer versions log a deprecation warning with the current React Three Fiber.

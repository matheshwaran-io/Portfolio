import { existsSync } from "node:fs";
import { join } from "node:path";
import { About } from "@/components/about";
import { Away } from "@/components/away";
import { Build } from "@/components/build";
import { Contact } from "@/components/contact";
import { Hero } from "@/components/hero";
import { Journey } from "@/components/journey";
import { Proof } from "@/components/proof";
import { SiteIndex } from "@/components/site-index";
import { Skills } from "@/components/skills";
import { Work } from "@/components/work";
import { lensPath } from "@/lib/glasses";

// The résumé link appears once public/resume.pdf exists. Checked when the site is built.
const hasResume = existsSync(join(process.cwd(), "public", "resume.pdf"));

export default function Page() {
  return (
    <>
      <SiteIndex />
      <main>
        <Hero />
        <About hasResume={hasResume} />
        <Skills />
        <Journey />
        <Work />
        <Build />
        <Proof hasResume={hasResume} />
        <Away />
        <Contact hasResume={hasResume} />
      </main>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <clipPath id="lens-shape" clipPathUnits="objectBoundingBox">
          <path d={lensPath} />
        </clipPath>
        <linearGradient id="coated" x1="0.2" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#6d68f0" />
          <stop offset="0.6" stopColor="#14151c" />
        </linearGradient>
      </svg>
    </>
  );
}

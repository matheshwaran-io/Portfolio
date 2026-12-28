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
import { additionalSkills, journey, person, site, skillLayers } from "@/lib/content";
import { lensPath } from "@/lib/glasses";
import { hasResume } from "@/lib/resume";

/** Several people share this name. This tells search engines which one the page is about. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: person.name, alternateName: [`${person.name} Portfolio`, "matheshwaran.in"], url: `${site}/` },
    {
      "@type": "ProfilePage",
      url: `${site}/`,
      mainEntity: {
        "@type": "Person",
        "@id": `${site}/#person`,
        name: person.name,
        alternateName: ["Matheshwaran", "matheshwaran-io"],
        description: `${person.role} in ${person.location} and MCA student at SRMIST`,
        url: `${site}/`,
        image: `${site}/hero/portrait-1760.avif`,
        jobTitle: person.role,
        email: `mailto:${person.email}`,
        telephone: person.phone,
        homeLocation: { "@type": "Place", name: person.location },
        knowsLanguage: person.languages,
        sameAs: [person.github, person.linkedin, person.instagram, person.threads],
        affiliation: { "@type": "CollegeOrUniversity", name: "SRM Institute of Science and Technology", alternateName: "SRMIST" },
        alumniOf: { "@type": "CollegeOrUniversity", name: journey.at(-1)!.place },
        knowsAbout: [...skillLayers.flatMap((layer) => layer.skills.map((skill) => skill.name)), ...additionalSkills.flatMap((group) => group.items)],
      },
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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

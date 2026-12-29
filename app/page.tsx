import { Contact } from "@/components/contact";
import { Hero } from "@/components/hero";
import { About, KindWords, Toolkit, Work, Worked } from "@/components/home-parts";
import { SiteHead } from "@/components/site-head";
import { additionalSkills, education, person, site, skillLayers } from "@/lib/content";

const statement =
  "I build web apps for the moments that go wrong: two students after the last seat, one ticket scanned twice, a photo of today\u2019s code sent to a friend.";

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
        alternateName: ["matheshwaran-io"],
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
        alumniOf: { "@type": "CollegeOrUniversity", name: education[1].place },
        knowsAbout: [...skillLayers.flatMap((layer) => layer.skills.map((skill) => skill.name)), ...additionalSkills.flatMap((group) => group.items)],
      },
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHead />
      <main>
        <Hero />
        <About />
        <section id="what-i-do" tabIndex={-1} aria-labelledby="what-i-do-title" data-ground="paper" className="section gutter">
          {/* Each word comes into focus as the page scrolls. The spaces stay outside, so lines break as usual. */}
          <h2 id="what-i-do-title" className="statement display">
            {statement.split(" ").map((word, i) => (
              <span key={i}>
                <span style={{ "--i": i } as React.CSSProperties}>{word}</span>{" "}
              </span>
            ))}
          </h2>
          <div className="more">
            <p>
              I&rsquo;m {person.name}, a full stack developer in {person.location}, in the second year of an MCA at SRM Institute of Science and Technology (SRMIST).
            </p>
            <p>
              <a href="/projects" className="button bg-snow text-page hover:bg-silver">
                See my projects
              </a>
              <a href="/about" className="button border border-edge hover:border-snow">
                More about me
              </a>
            </p>
          </div>
        </section>
        <Work />
        <Worked />
        <Toolkit />
        <KindWords />
        <Contact />
      </main>
    </>
  );
}

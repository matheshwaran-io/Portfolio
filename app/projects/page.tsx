import type { Metadata } from "next";
import { Build } from "@/components/build";
import { Case } from "@/components/case";
import { Foot } from "@/components/foot";
import { SiteHead } from "@/components/site-head";
import { categories, person } from "@/lib/content";

const title = `Projects | ${person.name}`;
const description = `Web apps by ${person.name}: research collaboration, elective registration, event tickets and attendance. The problem, how it is built, and the code.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/projects" },
  // Said again, because a page that has its own preview does not take over the picture from app/.
  openGraph: { type: "website", url: "/projects", siteName: person.name, title, description, locale: "en_IN", images: "/opengraph-image.png" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return (
    <>
      <SiteHead page="/projects" />
      <main>
        <section id="projects" tabIndex={-1} aria-labelledby="projects-title" className="section">
          <div className="gutter section-head">
            <h1 id="projects-title" className="display">
              Projects
            </h1>
            <p className="section-lead">Each screen has a lens on it. Move it to read the code behind.</p>
          </div>

          {categories.map(
            (category) =>
              category.projects.length > 0 && (
                <section key={category.name} aria-label={category.name} className="category">
                  <div className="gutter">
                    <h2 className="display">
                      {category.name} <span>{category.projects.length}</span>
                    </h2>
                  </div>
                  {category.projects.map((project) => (
                    <Case key={project.id} project={project} />
                  ))}
                </section>
              ),
          )}
        </section>
        <Build />
        <div className="gutter">
          <Foot />
        </div>
      </main>
    </>
  );
}

import type { Metadata } from "next";
import { Foot } from "@/components/foot";
import { SiteHead } from "@/components/site-head";
import { System } from "@/components/system";
import { systems } from "@/lib/architecture";
import { person, projects, proofUrl, repoUrl } from "@/lib/content";

const title = `Architectures | ${person.name}`;
const description = `How EventDeck and CuriousBees are built, by ${person.name}: follow one request through every layer of the system, down to the lines of code.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/architecture" },
  // Said again, because a page that has its own preview does not take over the picture from app/.
  openGraph: { type: "website", url: "/architecture", siteName: person.name, title, description, locale: "en_IN", images: "/opengraph-image.png" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return (
    <>
      <SiteHead page="/architecture" />
      <main>
        <section id="architecture" tabIndex={-1} aria-labelledby="architecture-title" className="section">
          <div className="gutter section-head">
            <h1 id="architecture-title" className="display">
              Architectures
            </h1>
            <p className="section-lead">Two systems, opened up. Pick a journey and follow one request through every layer.</p>
          </div>

          {systems.map(({ id, lead, layers, journeys, decisions }) => {
            const project = projects.find((one) => one.id === id)!;
            return (
              <section key={id} id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className="blueprint gutter">
                <div className="blueprint-head">
                  <h2 id={`${id}-title`} className="display">
                    {project.name}
                  </h2>
                  <p className="case-summary">{lead}</p>
                  <p className="case-links">
                    <a href={`/projects#${id}`} className="link" aria-label={`${project.name} in my projects`}>
                      See the project
                    </a>
                    <a href={repoUrl(project)} className="link" aria-label={`${project.name} code on GitHub`}>
                      Code on GitHub
                    </a>
                  </p>
                </div>

                <System
                  name={project.name}
                  layers={layers}
                  journeys={journeys.map(({ name, steps }) => ({ name, steps: steps.map((step) => ({ ...step, href: proofUrl(project, step.file, step.lines) })) }))}
                />

                <h3>Why it is built this way</h3>
                <ul className="reasons">
                  {decisions.map(({ title, text, file, lines }) => (
                    <li key={title}>
                      <h4>{title}</h4>
                      <p>{text}</p>
                      <a href={proofUrl(project, file, lines)} className="file" aria-label={`Read ${file} on GitHub`}>
                        {file.split("/").at(-1)}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </section>
        <div className="gutter">
          <Foot />
        </div>
      </main>
    </>
  );
}

import type { Metadata } from "next";
import { Foot } from "@/components/foot";
import { SiteHead } from "@/components/site-head";
import { categories, person, projects, repoUrl } from "@/lib/content";
import { hasResume } from "@/lib/resume";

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
          <div className="gutter">
            <div className="section-head">
              <h1 id="projects-title" className="display">
                Projects
              </h1>
              <p className="section-lead">What I have worked on, the problem behind each project, and how it is built.</p>
            </div>

            {categories.map(({ name, projects: shown }) => shown.length > 0 && (
              <section key={name} aria-label={name} className="category">
                <h2 className="display">
                  {name} <span>{shown.length}</span>
                </h2>
                {shown.map((project) => {
                  const onHome = projects.some(({ id }) => id === project.id);
                  return (
                    <article key={project.id} className="show" aria-labelledby={`${project.id}-title`}>
                      <figure>
                        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
                        <img
                          src={`/work/${project.id}-1200.avif`}
                          srcSet={`/work/${project.id}-1200.avif 1200w, /work/${project.id}-2160.avif 2160w`}
                          sizes="(min-width: 900px) 54vw, 91vw"
                          alt={project.alt}
                          width={1200}
                          height={750}
                          loading="lazy"
                        />
                        {project.sample && <figcaption>{project.sample}</figcaption>}
                      </figure>
                      <div>
                        <h3 id={`${project.id}-title`} className="display focus-in">
                          {project.name}
                        </h3>
                        <p className="show-summary">{project.summary}</p>
                        {project.role && <p className="text-steel">{project.role}</p>}
                        <dl>
                          {project.notes.slice(0, 2).map((note) => (
                            <div key={note.label}>
                              <dt>{note.label}</dt>
                              <dd>{note.text}</dd>
                            </div>
                          ))}
                          <div>
                            <dt>Built with</dt>
                            <dd>{project.stack.join(", ")}</dd>
                          </div>
                        </dl>
                        <p className="show-links">
                          {project.live && (
                            <a href={project.live} className="button bg-snow text-page hover:bg-white">
                              Open {project.name}
                            </a>
                          )}
                          {onHome && (
                            <a href={`/#${project.id}`} className="button border border-white/30 hover:border-white" aria-label={`Look inside ${project.name}`}>
                              Look inside
                            </a>
                          )}
                          {project.repo && (
                            <a href={repoUrl({ repo: project.repo })} className="link" aria-label={`${project.name} code on GitHub`}>
                              Code on GitHub
                            </a>
                          )}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </section>
            ))}
            <Foot hasResume={hasResume} />
          </div>
        </section>
      </main>
    </>
  );
}

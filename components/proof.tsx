import { certificate, cloudInternship, course, projects, repoUrl } from "@/lib/content";
import { LensPlate } from "./lens-plate";
import { ResumeActions } from "./resume-viewer";
import { SectionHead } from "./section-head";

/** The name and the dates, and the end of the sentence quoted next to the certificate. */
const reading = [
  { x: 0.47, y: 0.575 },
  { x: 0.66, y: 0.63 },
];

export function Proof({ hasResume }: { hasResume: boolean }) {
  return (
    <section id="proof" tabIndex={-1} aria-labelledby="proof-title" data-ground="light" className="section gutter">
      <SectionHead id="proof">Move the lens over the certificate to read it up close. Everything below it is open to check.</SectionHead>

      <div className="certificate">
        <LensPlate
          className="certificate-plate"
          ratio={1971 / 2850}
          stops={reading}
          picture={
            // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
            <img
              src="/proof/certificate-2850.avif"
              srcSet="/proof/certificate-1300.avif 1300w, /proof/certificate-2850.avif 2850w"
              sizes="(min-width: 1000px) 60vw, 91vw"
              alt={`${certificate.title} for Matheshwaran R. ${certificate.text}`}
              width={2850}
              height={1971}
              loading="lazy"
              draggable={false}
            />
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the same picture, larger */}
          <img src="/proof/certificate-2850.avif" alt="" width={2850} height={1971} loading="lazy" className="size-full" />
        </LensPlate>

        <div>
          <blockquote>
            <p className="certificate-quote">&ldquo;{certificate.quote}&rdquo;</p>
          </blockquote>
          <h3 className="mt-8 text-[1.3rem] font-[520] tracking-[-0.02em]">{certificate.title}</h3>
          <p>{certificate.from}</p>
          <p className="mt-3 text-ink-soft">{certificate.text}</p>
          <p className="mt-3 text-ink-soft">In this copy my register number is covered and the signatures are softened.</p>
          <p className="mt-3">
            <a href="/proof/certificate-2850.avif" className="link">
              Open it full size
            </a>
          </p>
        </div>
      </div>

      <dl className="proofs">
        {hasResume && (
          <div>
            <dt>Résumé</dt>
            <dd>
              <ul>
                <li>
                  <span>Full Stack Developer résumé (PDF)</span>
                  <ResumeActions />
                </li>
              </ul>
            </dd>
          </div>
        )}
        <div>
          <dt>Training</dt>
          <dd>
            <ul>
              <li>
                <span>{cloudInternship.name}</span>
                <span>
                  {cloudInternship.place}, {cloudInternship.year}
                </span>
              </li>
              <li>
                <span>{course.name}</span>
                <span>
                  {course.place}, {course.year}
                </span>
              </li>
            </ul>
          </dd>
        </div>
        <div>
          <dt>Repositories</dt>
          <dd>
            <ul>
              {projects.map((project) => (
                <li key={project.id}>
                  <a href={repoUrl(project)} className="link">
                    {project.repo}
                  </a>
                  <span>{project.stack.join(", ")}</span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </section>
  );
}

import { person } from "@/lib/content";
import { ResumeActions } from "./resume-viewer";

const statement =
  "I build web apps for the moments that go wrong: two students after the last seat, one ticket scanned twice, a photo of today’s code sent to a friend.";

export function About({ hasResume }: { hasResume: boolean }) {
  return (
    <section id="about" tabIndex={-1} aria-labelledby="about-title" data-ground="light" className="section gutter">
      <h2 id="about-title" className="sr-only">
        About
      </h2>
      {/* Each word comes into focus as the page scrolls. The spaces stay outside, so lines break as usual. */}
      <p className="statement display">
        {statement.split(" ").map((word, i) => (
          <span key={i}>
            <span style={{ "--i": i } as React.CSSProperties}>{word}</span>{" "}
          </span>
        ))}
      </p>

      <div className="about">
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img src="/about/print.avif" alt="Black and white portrait of Matheshwaran R, wearing the same silver glasses" width={1040} height={1300} loading="lazy" className="focus-in" />
        <div>
          <p>
            I&rsquo;m {person.name}, a full stack developer in the second year of an MCA at SRM Institute of Science and Technology, SRMIST (CGPA 8.71/10). From May to August 2026 I worked in a 14-member intern team as Team Lead and Full Stack Developer Intern on
            CuriousBees, an academic collaboration platform, and delivered its second version.
          </p>
          <p>
            My other projects handle elective registration, campus events and attendance. I work on both sides of each one: the screen, and the checks that hold
            when many people use it at once. I also freelance for clients, strengthening communication, customer handling and problem-solving. The code is public.
          </p>
          <dl className="facts">
            <div>
              <dt>Based in</dt>
              <dd>{person.location}</dd>
            </div>
            <div>
              <dt>Studying</dt>
              <dd>
                MCA at SRMIST, <span className="whitespace-nowrap">Jun 2025&ndash;May 2027</span> (CGPA 8.71/10)
              </dd>
            </div>
            <div>
              <dt>Latest role</dt>
              <dd>Team Lead and Full Stack Developer Intern, May&ndash;Aug 2026</dd>
            </div>
            <div>
              <dt>Main tools</dt>
              <dd>TypeScript, React, Next.js, Node.js, NestJS, PostgreSQL</dd>
            </div>
            <div>
              <dt>Languages</dt>
              <dd>{person.languages.join(", ")}</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd className="flex flex-wrap gap-x-6">
                <a href={person.phoneHref} className="link whitespace-nowrap">
                  {person.phone}
                </a>
                <a href={person.github} className="link">
                  GitHub
                </a>
                <a href={person.linkedin} className="link">
                  LinkedIn
                </a>
              </dd>
            </div>
            {hasResume && (
              <div>
                <dt>Résumé</dt>
                <dd>
                  <ResumeActions />
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </section>
  );
}

import { person } from "@/lib/content";
import { channels, Icon } from "./channels";
import { ResumeActions } from "./resume-viewer";

const statement =
  "I build web apps for the moments that go wrong: two students after the last seat, one ticket scanned twice, a photo of today’s code sent to a friend.";

export function About({ hasResume }: { hasResume: boolean }) {
  return (
    <section id="about" tabIndex={-1} aria-labelledby="about-title" data-ground="light">
      <div className="hello gutter">
        <div>
          <p className="text-steel">About</p>
          <h2 id="about-title" className="display focus-in">
            A little about me
          </h2>
          <p>
            I&rsquo;m studying for an MCA at SRMIST. I spent the summer of 2026{" "}
            <a href="#curiousbees" className="link">
              building CuriousBees in a team of 14
            </a>
            , and I make apps that{" "}
            <a href="#electify" className="link">
              hold up when everyone clicks at once
            </a>
            .
          </p>
          <a href="#more" className="button bg-snow text-page hover:bg-white">
            More about me <span aria-hidden>&darr;</span>
          </a>
        </div>

        <figure className="card focus-in">
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
          <img src="/about/card.avif" alt="Portrait of Matheshwaran R in a black suit and silver glasses" width={800} height={1000} loading="lazy" />
          <figcaption>
            {person.name} <span>{person.location}</span>
          </figcaption>
        </figure>

        <div>
          <p className="text-steel">Contact</p>
          <h3 className="display focus-in">Say hello</h3>
          <ul>
            {channels.map(({ name, href, icon }) => (
              <li key={name}>
                <a href={href} className="chip">
                  <span className="disc">
                    <Icon path={icon} />
                  </span>
                  {/* The address itself, where the column is wide enough for it. */}
                  {name === "Email" && <span className="max-xl:hidden">{person.email}</span>}
                  <span className={name === "Email" ? "xl:hidden" : undefined}>{name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="section gutter">
        {/* Each word comes into focus as the page scrolls. The spaces stay outside, so lines break as usual. */}
        <p className="statement display">
          {statement.split(" ").map((word, i) => (
            <span key={i}>
              <span style={{ "--i": i } as React.CSSProperties}>{word}</span>{" "}
            </span>
          ))}
        </p>

        <div id="more" className="about">
          <div>
            <p>
              I&rsquo;m {person.name}, a full stack developer in the second year of an MCA at SRM Institute of Science and Technology, SRMIST (CGPA 8.71/10). From May to August 2026 I worked in a 14-member intern team as Team Lead and Full Stack Developer Intern on
              CuriousBees, an academic collaboration platform, and delivered its second version.
            </p>
            <p>
              My other projects handle elective registration, campus events and attendance. I work on both sides of each one: the screen, and the checks that hold
              when many people use it at once. I also freelance for clients, strengthening communication, customer handling and problem-solving. The code is public.
            </p>
          </div>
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
              <dt>Phone</dt>
              <dd>
                <a href={person.phoneHref} className="link whitespace-nowrap">
                  {person.phone}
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

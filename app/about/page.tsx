import type { Metadata } from "next";
import { Away } from "@/components/away";
import { Certificates } from "@/components/certificates";
import { channels, Icon } from "@/components/channels";
import { City } from "@/components/city";
import { Foot } from "@/components/foot";
import { Rail } from "@/components/rail";
import { SiteHead } from "@/components/site-head";
import { Skills } from "@/components/skills";
import { education, experience, person, projects } from "@/lib/content";
import { getYear, sumUp } from "@/lib/contributions";
import { lensPath } from "@/lib/glasses";
import { tools } from "@/lib/tools";

const title = `About | ${person.name}`;
const description = `${person.name} is a full stack developer in ${person.location} and an MCA student at SRMIST. Experience, education, tools and a year of work on GitHub.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/about" },
  // Said again, because a page that has its own preview does not take over the picture from app/.
  openGraph: { type: "profile", url: "/about", siteName: person.name, title, description, locale: "en_IN", images: "/opengraph-image.png" },
  twitter: { card: "summary_large_image", title, description },
};

const parts = [
  { id: "experience", title: "Experience" },
  { id: "education", title: "Education" },
  { id: "toolkit", title: "Toolkit" },
  { id: "github", title: "GitHub" },
  { id: "skills", title: "Skills" },
  { id: "certificates", title: "Certificates" },
];

const Part = ({ id, heading, children }: { id: string; heading: string; children: React.ReactNode }) => (
  <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className="part">
    <p className="text-steel">{parts.find((part) => part.id === id)!.title}</p>
    <h2 id={`${id}-title`} className="display focus-in">
      {heading}
    </h2>
    {children}
  </section>
);

export default async function Page() {
  const year = await getYear();
  const { total, active, streak, most } = sumUp(year.counts);

  return (
    <>
      <SiteHead page="/about" />
      <main>
        <section id="about" tabIndex={-1} aria-labelledby="about-title" className="me gutter">
          <div>
            <h1 id="about-title" className="display">
              About me
            </h1>
            <p>
              I&rsquo;m Matheshwaran, a{" "}
              <a href="/projects" className="link">
                full stack developer
              </a>{" "}
              in {person.location}. I&rsquo;m in the second year of an MCA at SRMIST, and I spent the summer of 2026{" "}
              <a href={`/projects#${projects[0].id}`} className="link">
                building CuriousBees
              </a>{" "}
              in a team of 14.
            </p>
            <p>
              Since then I&rsquo;ve built apps for elective registration, campus events and attendance. I work on both sides of each one: the screen people use, and{" "}
              <a href={`/projects#${projects[1].id}`} className="link">
                the checks that hold
              </a>{" "}
              when many of them use it at once. I also freelance for clients. I speak {person.languages.join(" and ")}.
            </p>
            <ul>
              {channels.map(({ name, href, icon }) => (
                <li key={name}>
                  <a href={href} aria-label={name} className="disc">
                    <Icon path={icon} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <figure className="card">
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
            <img src="/about/card.avif" alt="Portrait of Matheshwaran R in a black suit and silver glasses" width={800} height={1000} />
            <figcaption>
              {person.name} <span>{person.location}</span>
            </figcaption>
          </figure>
        </section>

        <div className="parts gutter">
          <Rail parts={parts} />
          <div>
            <Part id="experience" heading="What I’ve worked on">
              <ol className="line">
                {experience.map((stop) => (
                  <li key={stop.place}>
                    <svg viewBox="-0.06 -0.06 1.12 1.12" preserveAspectRatio="none" aria-hidden>
                      <path d={lensPath} />
                    </svg>
                    <div className="line-head">
                      <h3>{stop.place}</h3>
                      <p>{stop.title}</p>
                    </div>
                    <p className="text-steel">{stop.span}</p>
                    <p className="line-text">{stop.text}</p>
                    {stop.points.length > 0 && (
                      <ul>
                        {stop.points.map(({ id, text }) => (
                          <li key={text}>
                            {id && (
                              <>
                                <a href={`/projects#${id}`} className="link">
                                  {projects.find((project) => project.id === id)!.name}
                                </a>
                                :{" "}
                              </>
                            )}
                            {text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </Part>

            <Part id="education" heading="Where I study">
              <dl className="rows">
                {education.map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>
                      {row.title}
                      <span>{row.place}</span>
                      <span>{row.note}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </Part>

            <Part id="toolkit" heading="Tools I use">
              <ul className="tools">
                {tools.map(({ name, use, icon }) => (
                  <li key={name}>
                    <span>
                      <Icon path={icon} />
                    </span>
                    <p>
                      <b>{name}</b> {use}
                    </p>
                  </li>
                ))}
              </ul>
            </Part>

            <Part id="github" heading="My year on GitHub">
              <City {...year} label={`${total} contributions on ${active} days in the last year, at most ${most} in one day`} />
              <dl className="sums">
                {[
                  ["Contributions", total.toLocaleString("en")],
                  ["Active days", active],
                  ["Longest streak", `${streak} days`],
                  ["Most in one day", most],
                ].map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <a href={person.github} className="link inline-flex min-h-11 items-center">
                See my GitHub
              </a>
            </Part>
          </div>
        </div>

        <Skills />
        <Certificates />
        <Away />

        <div className="gutter">
          <div className="talk">
            <h2 className="display">Want to talk?</h2>
            <a href="/projects" className="button border border-edge hover:border-snow">
              See my projects
            </a>
            <a href={`mailto:${person.email}`} className="button bg-snow text-page hover:bg-silver">
              Email me
            </a>
          </div>
          <Foot />
        </div>
      </main>
    </>
  );
}

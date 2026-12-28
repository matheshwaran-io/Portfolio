import { certificate, cloudCertificate, experience, person } from "@/lib/content";
import { tools } from "@/lib/tools";
import { Icon } from "./channels";

const Head = ({ id, label, title, children }: { id: string; label: string; title: string; children?: React.ReactNode }) => (
  <header className="module-head">
    <div>
      <p className="text-steel">{label}</p>
      <h2 id={`${id}-title`} className="display focus-in">
        {title}
      </h2>
    </div>
    {children}
  </header>
);

export function Worked() {
  return (
    <section id="worked" tabIndex={-1} aria-labelledby="worked-title" className="module worked gutter">
      <Head id="worked" label="Experience" title="Where I’ve worked">
        <a href="/about#experience" className="link more-link">
          Full story <span aria-hidden>→</span>
        </a>
      </Head>
      <ol>
        {experience.map(({ place, title, span, chips, mark, href }) => (
          <li key={place}>
            <span className="logo" aria-hidden>
              {mark.startsWith("/") ? (
                // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
                <img src={mark} alt="" width={180} height={180} loading="lazy" />
              ) : (
                <svg viewBox="0 0 24 24">
                  <path d={mark} />
                </svg>
              )}
            </span>
            <div>
              <h3>
                <a href={href}>{place}</a>
              </h3>
              <p className="text-steel">{span}</p>
            </div>
            <p>{title}</p>
            <ul>
              {chips.map((chip) => (
                <li key={chip} className="chip">
                  {chip}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Toolkit() {
  return (
    <section id="tools" tabIndex={-1} aria-labelledby="tools-title" className="module toolkit">
      <Head id="tools" label="Toolkit" title="Tools I use" />
      {/* The second row is the first one again, so that it can go round without an end. */}
      <div className="belt">
        {[false, true].map((copy) => (
          <ul key={String(copy)} aria-hidden={copy || undefined}>
            {tools.map(({ name, icon }) => (
              <li key={name}>
                <Icon path={icon} />
                {name}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

/** Only what is really written down somewhere: both quotes are from certificates. */
const words = [
  { ...certificate, place: "SRMIST, internship certificate" },
  { ...cloudCertificate, place: "Cloud internship certificate, grade O (Outstanding)" },
];

export function KindWords() {
  return (
    <section id="words" tabIndex={-1} aria-labelledby="words-title" data-ground="paper" className="module words gutter">
      <Head id="words" label="Kind words" title="From where I’ve trained" />
      <ul>
        {words.map(({ quote, strong, by, place, mark }) => (
          <li key={by}>
            <figure className="note">
              <blockquote>
                “
                {quote.split(new RegExp(`(${strong.join("|")})`)).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}”
              </blockquote>
              <figcaption>
                <span className="logo" aria-hidden>
                  <svg viewBox="0 0 24 24">
                    <path d={mark} />
                  </svg>
                </span>
                <span>
                  <b>{by}</b>
                  <a href="/about#certificates" className="link">
                    {place}
                  </a>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
        <li>
          <div className="note" data-open>
            <p>We worked together? This one is waiting for your words.</p>
            <a href={`mailto:${person.email}?subject=${encodeURIComponent("A few words about working with you")}`} className="button border border-edge hover:border-snow">
              Write a few words
            </a>
          </div>
        </li>
      </ul>
    </section>
  );
}

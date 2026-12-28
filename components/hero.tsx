import { person } from "@/lib/content";
import { HeroFilm } from "./hero-film";

const [firstName, initial] = person.name.split(" ");

const at = (enter: number, leave = 2) => ({ "--in": enter, "--out": leave }) as React.CSSProperties;

/**
 * The address bar of desktop browsers prepares pages unseen, and tabs open in the background. The time limit of the intro, `give-up` in
 * globals.css, starts when the page is first seen. In its first frame, because the clock of animations only catches up then.
 */
const whenSeen = `if(document.hidden)document.addEventListener("visibilitychange",()=>requestAnimationFrame(()=>document.querySelector(".intro")?.getAnimations().forEach((a)=>{a.currentTime=0})),{once:true})`;

export function Hero() {
  return (
    <section id="top" className="hero" aria-label="Introduction">
      <script dangerouslySetInnerHTML={{ __html: whenSeen }} />
      <HeroFilm>
        <div className="hero-copy gutter">
          {/* The canvas of the intro writes the visible part. The initial is for screen readers and search engines. */}
          <h1 className="display hero-word">
            {firstName}
            <span className="sr-only"> {initial}</span>
          </h1>
          <p className="hero-line">
            {person.role}. <span className="text-steel">I build the screen people use and the system that keeps it right.</span>
          </p>
          <div className="hero-actions">
            <a href="/projects" className="button bg-snow text-page hover:bg-white">
              View projects
            </a>
            <a href={`mailto:${person.email}`} className="button border border-white/30 hover:border-white">
              Email me
            </a>
          </div>
        </div>

        {/* Without WebGL the same story is told by stills. They only load when they are about to be shown. */}
        <div className="flat" aria-hidden>
          {["glasses", "film-wide", "film-left", "film-right"].map((still) => (
            // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
            <img key={still} src={`/hero/${still}.avif`} alt="" className={still} loading="lazy" />
          ))}
        </div>

        <div className="cap cap-turn" style={at(0.31, 0.5)}>
          <p className="display text-[clamp(1.7rem,3vw,3.2rem)]">See it from my side.</p>
          <p className="cap-hint">Drag to turn the glasses.</p>
        </div>
        <div className="cap cap-left" style={at(0.62)}>
          <Screen />
        </div>
        <div className="cap cap-right" style={at(0.67)}>
          <System />
        </div>
      </HeroFilm>

      {/* The end of the film as plain pictures, for visitors who asked for less motion or have no scripts. */}
      <div className="both">
        <figure>
          <picture>
            <source media="(max-aspect-ratio: 85/100)" srcSet="/hero/film-left.avif" width={780} height={1688} />
            <img src="/hero/film-wide.avif" alt="Seen through silver glasses: Electify's sign-up page in one lens, the code that checks for free seats in the other" width={2400} height={1500} loading="lazy" />
          </picture>
          <figcaption>
            <Screen />
          </figcaption>
        </figure>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
          <img src="/hero/film-right.avif" alt="The same view through the other lens: the code that checks for free seats" width={780} height={1688} loading="lazy" />
          <figcaption>
            <System />
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

const Screen = () => (
  <>
    <p className="cap-title">The screen people use.</p>
    <p>Electify, where students choose their electives.</p>
  </>
);

const System = () => (
  <>
    <p className="cap-title">The system that keeps it right.</p>
    <p>The check that stops a full elective from taking one more.</p>
  </>
);

import { journey } from "@/lib/content";
import { SectionHead } from "./section-head";

const FIRST = 2021;
const LAST = 2027;
const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
const share = (year: number) => (year - FIRST) / (LAST - FIRST);

export function Journey() {
  return (
    <section id="journey" tabIndex={-1} aria-labelledby="journey-title" data-ground="light" className="section gutter">
      <SectionHead id="journey" />

      <div className="axis" aria-hidden>
        {years.map((year) => (
          <span key={year} style={{ left: `${share(year) * 100}%` }}>
            {year}
          </span>
        ))}
      </div>
      <ol className="journey">
        {journey.map((stop) => (
          <li key={stop.title}>
            <div>
              <h3>{stop.title}</h3>
              <p>{stop.place}</p>
              <p>{stop.span}</p>
              {stop.text && <p className="text-ink-soft">{stop.text}</p>}
            </div>
            <div className="lane" aria-hidden>
              <i data-point={stop.from === stop.to || undefined} style={{ left: `${share(stop.from) * 100}%`, width: `${(share(stop.to) - share(stop.from)) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

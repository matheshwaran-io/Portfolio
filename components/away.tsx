import { away } from "@/lib/content";
import { SectionHead } from "./section-head";

export function Away() {
  return (
    <section id="away" tabIndex={-1} aria-labelledby="away-title" className="section gutter">
      <SectionHead id="away" title="Away from keyboard" />
      <ul className="away">
        {away.map(({ key, word, text }) => (
          <li key={key} data-blank={!word || undefined}>
            <span className="display" aria-hidden>
              {key}
            </span>
            {word ? (
              <p className="whitespace-pre-line">
                <b>{word}</b> {text}
              </p>
            ) : (
              <p>Not decided yet</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

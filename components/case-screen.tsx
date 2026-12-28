"use client";

import { useState } from "react";

export type Stop = { title: string; text: string; file: string; href: string };

/** A project's screen, and three things in its code worth knowing. */
export function CaseScreen({ name, src, alt, stops }: { name: string; src: string; alt: string; stops: Stop[] }) {
  const [at, setAt] = useState(0);

  return (
    <div className="case-screen">
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
      <img
        src={`${src}-2160.avif`}
        srcSet={`${src}-1200.avif 1200w, ${src}-2160.avif 2160w`}
        sizes="(min-width: 68rem) 56vw, 91vw"
        alt={alt}
        width={2160}
        height={1350}
        loading="lazy"
      />
      <ol className="stops" aria-label={`Three things to know about ${name}`}>
        {stops.map((stop, i) => (
          <li key={stop.title} data-on={i === at || undefined}>
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
              {stop.title}
            </button>
            <div>
              <p>{stop.text}</p>
              <a href={stop.href} className="file" aria-label={`Read ${stop.file} on GitHub`}>
                {stop.file.split("/").at(-1)}
              </a>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

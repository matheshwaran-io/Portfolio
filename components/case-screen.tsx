"use client";

import { useRef, useState, type ReactNode } from "react";
import { LensPlate, type LensHandle, type Point } from "./lens-plate";

export type Stop = Point & { title: string; text: string; file: string; href: string };

/** A project's screen with a lens on it, and the three places worth looking at. */
export function CaseScreen({ name, src, alt, stops, children }: { name: string; src: string; alt: string; stops: Stop[]; children: ReactNode }) {
  const lens = useRef<LensHandle>(null);
  const [at, setAt] = useState(0);

  return (
    <div className="case-screen">
      <LensPlate
        ref={lens}
        stops={stops}
        onStop={setAt}
        ratio={0.625}
        className="case-plate"
        picture={
          // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
          <img
            src={`${src}-2160.avif`}
            srcSet={`${src}-1200.avif 1200w, ${src}-2160.avif 2160w`}
            sizes="(min-width: 68rem) 56vw, max(91vw, 740px)"
            alt={alt}
            width={2160}
            height={1350}
            loading="lazy"
            draggable={false}
          />
        }
      >
        {children}
      </LensPlate>
      <ol className="stops" aria-label={`Three places to look in ${name}`}>
        {stops.map((stop, i) => (
          <li key={stop.title} data-on={i === at || undefined}>
            <button
              type="button"
              aria-pressed={i === at}
              onClick={() => {
                setAt(i);
                lens.current?.go(i);
              }}
            >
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

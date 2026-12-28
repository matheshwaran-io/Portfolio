"use client";

import { useState } from "react";
import { offers, projects } from "@/lib/content";
import { useCentered } from "@/lib/use-centered";
import { SectionHead } from "./section-head";

/** Four kinds of work. The projects behind the one being read are in focus, the others are not. */
export function Build() {
  const centred = useCentered(".offer");
  const [picked, setPicked] = useState<number | null>(null);
  const { seenIn } = offers[picked ?? centred];

  return (
    <section id="build" tabIndex={-1} aria-labelledby="build-title" data-ground="paper" className="section gutter">
      <SectionHead id="build" title="What I can build">Four kinds of work I have done before, and the projects that show each one.</SectionHead>
      <div className="build">
        <ul className="screens" aria-hidden>
          {projects.map((project) => (
            <li key={project.id} data-on={seenIn.includes(project.id) || undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
              <img src={`/work/${project.id}-1200.avif`} alt="" width={1200} height={750} loading="lazy" />
            </li>
          ))}
        </ul>
        <ul>
          {offers.map((offer, i) => (
            <li
              key={offer.title}
              className="offer"
              data-on={i === (picked ?? centred) || undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(i)}
              onPointerLeave={() => setPicked(null)}
              onFocus={() => setPicked(i)}
              onBlur={() => setPicked(null)}
            >
              <h3 className="display">{offer.title}</h3>
              <p>{offer.text}</p>
              <p className="offer-links">
                {projects
                  .filter((project) => offer.seenIn.includes(project.id))
                  .map((project) => (
                    <a key={project.id} href={`#${project.id}`} className="link">
                      {project.name}
                    </a>
                  ))}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

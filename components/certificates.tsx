import { certificate, cloudCertificate, person } from "@/lib/content";
import { SectionHead } from "./section-head";

/** In each picture, everything private was covered before it came here. */
const certificates = [
  {
    ...certificate,
    small: "/proof/certificate-1300.avif 1300w",
    large: "/proof/certificate-2850.avif",
    width: 2850,
    height: 1971,
    covered: "In this copy my register number is covered and the signatures are softened.",
  },
  {
    ...cloudCertificate,
    small: "/proof/cloud-1000.avif 1000w",
    large: "/proof/cloud-2000.avif",
    width: 2000,
    height: 2830,
    covered: "In this copy both ID numbers and the QR code that holds one are covered, and the signatures are softened.",
  },
];

export function Certificates() {
  return (
    <section id="certificates" tabIndex={-1} aria-labelledby="certificates-title" data-ground="paper" className="section gutter">
      <SectionHead id="certificates" title="Certificates" />
      {certificates.map(({ title, from, text, quote, small, large, width, height, covered }) => (
        <article key={title} className="certificate" data-upright={height > width || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
          <img
            src={large}
            srcSet={`${small}, ${large} ${width}w`}
            sizes={height > width ? "(min-width: 1000px) 36rem, 91vw" : "(min-width: 1000px) 60vw, 91vw"}
            alt={`${title} for ${person.name}. ${text}`}
            width={width}
            height={height}
            loading="lazy"
          />

          <div>
            <blockquote>
              <p className="certificate-quote">&ldquo;{quote}&rdquo;</p>
            </blockquote>
            <h3 className="mt-8 text-[1.3rem] font-[520] tracking-[-0.02em]">{title}</h3>
            <p>{from}</p>
            <p className="mt-3 text-steel">{text}</p>
            <p className="mt-3 text-steel">{covered}</p>
            <p className="mt-3">
              <a href={large} className="link" aria-label={`Open the ${title.toLowerCase()} full size`}>
                Open it full size
              </a>
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}

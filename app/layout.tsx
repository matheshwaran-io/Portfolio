import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import { additionalSkills, journey, person, site, skillLayers } from "@/lib/content";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });
// Only for code, which is never on the first screen.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });

const title = `${person.name}, ${person.role}`;
const description = `Portfolio of ${person.name}, a full stack developer in ${person.location} and MCA student at SRMIST. Projects in Next.js, NestJS and PostgreSQL, with the code to read.`;

export const metadata: Metadata = {
  metadataBase: new URL(site),
  alternates: { canonical: "/" },
  title: `${title} | Portfolio`,
  description,
  authors: [{ name: person.name, url: person.github }],
  robots: { "max-image-preview": "large" },
  openGraph: { type: "website", url: "/", siteName: person.name, title, description, locale: "en_IN" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#0a0b0d", colorScheme: "dark", viewportFit: "cover" };

/** Several people share this name. This tells search engines which one the page is about. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: person.name, alternateName: [`${person.name} Portfolio`, "matheshwaran.in"], url: `${site}/` },
    {
      "@type": "ProfilePage",
      url: `${site}/`,
      mainEntity: {
        "@type": "Person",
        "@id": `${site}/#person`,
        name: person.name,
        alternateName: ["Matheshwaran", "matheshwaran-io"],
        description: `${person.role} in ${person.location} and MCA student at SRMIST`,
        url: `${site}/`,
        image: `${site}/hero/portrait-1760.avif`,
        jobTitle: person.role,
        email: `mailto:${person.email}`,
        telephone: person.phone,
        homeLocation: { "@type": "Place", name: person.location },
        knowsLanguage: person.languages,
        sameAs: [person.github, person.linkedin, person.instagram, person.threads],
        affiliation: { "@type": "CollegeOrUniversity", name: "SRM Institute of Science and Technology", alternateName: "SRMIST" },
        alumniOf: { "@type": "CollegeOrUniversity", name: journey.at(-1)!.place },
        knowsAbout: [...skillLayers.flatMap((layer) => layer.skills.map((skill) => skill.name)), ...additionalSkills.flatMap((group) => group.items)],
      },
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} ${mono.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        {children}
      </body>
    </html>
  );
}

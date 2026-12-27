import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import { journey, person, skillLayers } from "@/lib/content";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });
// Only for code, which is never on the first screen.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });

const title = `${person.name}, ${person.role}`;
const description =
  "Full stack developer and MCA student at SRMIST. Four projects built with Next.js, NestJS and PostgreSQL, with the code there to read.";

// Set this to the final address before going live. Until then no canonical URL is claimed.
const site = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(site && { metadataBase: new URL(site), alternates: { canonical: "/" } }),
  title,
  description,
  authors: [{ name: person.name, url: person.github }],
  openGraph: { type: "website", siteName: person.name, title, description, locale: "en_IN" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#0a0b0d", colorScheme: "dark", viewportFit: "cover" };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: person.name,
  jobTitle: person.role,
  email: `mailto:${person.email}`,
  ...(site && { url: site }),
  sameAs: [person.github, person.linkedin],
  affiliation: { "@type": "CollegeOrUniversity", name: "SRMIST" },
  alumniOf: { "@type": "CollegeOrUniversity", name: journey.at(-1)!.place },
  knowsAbout: skillLayers.flatMap((layer) => layer.skills.map((skill) => skill.name)),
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

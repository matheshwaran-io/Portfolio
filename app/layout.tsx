import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import { person, site } from "@/lib/content";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

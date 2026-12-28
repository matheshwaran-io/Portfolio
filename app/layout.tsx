import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import { Resume } from "@/components/resume";
import { person, site } from "@/lib/content";
import { lensPath } from "@/lib/glasses";
import { resumePicture } from "@/lib/resume";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });
// Only for code, which is never on the first screen.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });

const title = `${person.name}, ${person.role}`;
const description = `Portfolio of ${person.name}, a full stack developer in ${person.location} and MCA student at SRMIST. Projects in Next.js, NestJS and PostgreSQL, with the code to read.`;

/** Runs in the head, before anything is painted. Also when the page comes back from the browser's memory, and when another tab changes the theme. */
const themeScript = `(()=>{const set=()=>{let t;try{t=localStorage.getItem("theme")}catch{}document.documentElement.dataset.theme=t==="light"?"light":"dark"};set();addEventListener("pageshow",(e)=>e.persisted&&set());addEventListener("storage",(e)=>e.key==="theme"&&set())})()`;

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
    <html lang="en" className={`${mona.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        {resumePicture && <Resume picture={resumePicture} />}
        <svg width="0" height="0" className="absolute" aria-hidden>
          <clipPath id="lens-shape" clipPathUnits="objectBoundingBox">
            <path d={lensPath} />
          </clipPath>
          <linearGradient id="coated" x1="0.2" y1="0" x2="0.5" y2="1">
            <stop offset="0" style={{ stopColor: "var(--mark)" }} />
            <stop offset="0.6" style={{ stopColor: "var(--mark-end)" }} />
          </linearGradient>
        </svg>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { person } from "@/lib/content";

export const metadata: Metadata = { title: `Page not found | ${person.name}` };

export default function NotFound() {
  return (
    <main className="gutter grid min-h-dvh content-center justify-items-start gap-7">
      <h1 className="display text-[clamp(2.9rem,7.6vw,8.4rem)]">Page not found</h1>
      <p className="section-lead">There is nothing at this address. My projects and contact details are all on the home page.</p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- next/link would be sent along with the home page too */}
      <a href="/" className="button bg-snow text-page hover:bg-white">
        Go to the home page
      </a>
    </main>
  );
}

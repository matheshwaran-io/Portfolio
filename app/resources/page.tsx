import type { Metadata } from "next";
import { Foot } from "@/components/foot";
import { ResourceList } from "@/components/resource-list";
import { SiteIndex } from "@/components/site-index";
import { person } from "@/lib/content";
import { hasResume } from "@/lib/resume";

const title = `Resources | ${person.name}`;
const description = "Websites, UI components, fonts, AI skills and tools for designing and building on the web. Search the list or browse it by group.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/resources" },
  // Said again, because a page that has its own preview does not take over the picture from app/.
  openGraph: { type: "website", url: "/resources", siteName: person.name, title, description, locale: "en_IN", images: "/opengraph-image.png" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return (
    <>
      <SiteIndex page="/resources" />
      <main>
        <section id="resources" tabIndex={-1} aria-labelledby="resources-title" className="section">
          <div className="gutter">
            <div className="section-head">
              <h1 id="resources-title" className="display">
                Resources
              </h1>
              <p className="section-lead">Sites, components and AI tools for designing and building on the web.</p>
            </div>
            <ResourceList />
            <Foot hasResume={hasResume} />
          </div>
        </section>
      </main>
    </>
  );
}

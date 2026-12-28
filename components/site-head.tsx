"use client";

import { useEffect, useState } from "react";
import { menu, person } from "@/lib/content";
import { useTheme } from "@/lib/theme";
import { ResumeLink } from "./resume";
import { ThemeToggle } from "./theme-toggle";

/** Links in the page change the view as a lens does, out of focus and back, instead of flying past everything in between. */
function refocus(e: MouseEvent) {
  const link = (e.target as Element).closest<HTMLAnchorElement>('main a[href*="#"], header a[href*="#"]');
  const goal = link && link.host === location.host && link.pathname === location.pathname && document.getElementById(link.hash.slice(1));
  const plain = !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  if (!goal || !plain || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  e.preventDefault();
  document.startViewTransition(() => {
    location.hash = link.hash;
    // Setting the same hash twice does nothing, but following the same link twice should.
    goal.scrollIntoView();
  });
}

/** `page` is the address of the page this stands on, as the menu writes it. */
export function SiteHead({ page = "/#top" }: { page?: string }) {
  const theme = useTheme();
  const [gathered, setGathered] = useState(false);

  useEffect(() => {
    const read = () => setGathered(scrollY > 80);
    read();
    addEventListener("scroll", read, { passive: true });
    document.addEventListener("click", refocus);
    return () => {
      removeEventListener("scroll", read);
      document.removeEventListener("click", refocus);
    };
  }, []);

  return (
    <>
      <a href={page === "/#top" ? "#what-i-do" : `#${page.slice(1)}`} className="button fixed top-3 left-3 z-50 -translate-y-24 bg-coat text-page focus:translate-y-0">
        Skip to content
      </a>

      {/* Spread out at the top of a page. It gathers in the middle once the page moves. */}
      <header className="site-head" data-gathered={gathered || undefined}>
        <a href={menu[0].href} className="site-me" aria-label={`${person.name}, home`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
          <img src="/about/face.avif" alt="" width={160} height={160} />
          <span>{person.name}</span>
        </a>
        <div className="site-pill">
          <nav aria-label="Main">
            {menu.map(({ title, href, icon }) => (
              <a key={title} href={href} aria-current={href === page ? "page" : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d={icon} />
                </svg>
                {title}
              </a>
            ))}
          </nav>
          <ThemeToggle />
        </div>
        <div className="site-actions">
          <ResumeLink className="site-resume">RESUME</ResumeLink>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- like the menu: a page of its own, not one fetched into this one */}
          <a href="/#contact" className="site-hello" aria-label="Say hello">
            <span aria-hidden>👋</span>
            <span>Say hello</span>
          </a>
        </div>
      </header>
      {/* A new one for each theme: Safari on an iPhone colours the strip behind the clock once per element. */}
      <div key={theme} className="site-veil" aria-hidden />
    </>
  );
}

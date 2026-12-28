"use client";

import { useEffect } from "react";
import { menu, person } from "@/lib/content";
import { useCentered } from "@/lib/use-centered";
import { ResumeLink } from "./resume";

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
  const home = page === "/#top";
  // 0 is the first screen, where the bar is clear.
  const here = useCentered("main > section[id]");

  useEffect(() => {
    document.addEventListener("click", refocus);
    return () => document.removeEventListener("click", refocus);
  }, []);

  return (
    <>
      <a href={home ? "#what-i-do" : `#${page.slice(1)}`} className="button fixed top-3 left-3 z-50 -translate-y-24 bg-coat text-page focus:translate-y-0">
        Skip to content
      </a>

      <header className="site-head" data-solid={here > 0 || !home || undefined}>
        <a href={menu[0].href} className="site-name">
          {person.name}
        </a>
        <nav aria-label="Main">
          {menu.map(({ title, href }) => (
            <a key={title} href={href} aria-current={href === page ? "page" : undefined} className="head-link">
              {title}
            </a>
          ))}
        </nav>
        <a href={`mailto:${person.email}`} className="site-mail head-link">
          Email me
        </a>
        <ResumeLink className="site-resume">Résumé</ResumeLink>
      </header>
    </>
  );
}

"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { menu, person, sections } from "@/lib/content";
import { useCentered } from "@/lib/use-centered";

/** The browser follows the link first. Then the keyboard carries on from that section. */
const carryOn = (id: string) => setTimeout(() => document.getElementById(id)?.focus({ preventScroll: true }), 60);

/** Links in the page change the view as a lens does, out of focus and back, instead of flying past everything in between. */
function refocus(e: MouseEvent) {
  const link = (e.target as Element).closest<HTMLAnchorElement>('main a[href*="#"], header a[href*="#"]');
  const goal = link && link.host === location.host && link.pathname === location.pathname && document.getElementById(link.hash.slice(1));
  const plain = !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  if (!goal || !plain || link.closest("dialog") || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  e.preventDefault();
  document.startViewTransition(() => {
    location.hash = link.hash;
    // Setting the same hash twice does nothing, but following the same link twice should.
    goal.scrollIntoView();
  });
}

/** `page` is the address of the page this stands on. The sections are all on the first one. */
export function SiteIndex({ page = "/" }: { page?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(0);
  // 0 is the hero, which is not in the list.
  const here = useCentered("main > section[id]");
  const home = page === "/";
  const at = home ? `/#${here ? sections[here - 1].id : "top"}` : page;

  useEffect(() => {
    document.addEventListener("click", refocus);
    return () => document.removeEventListener("click", refocus);
  }, []);

  const links = () => [...list.current!.querySelectorAll("a")];

  const show = () => {
    const start = Math.max(here - 1, 0);
    dialog.current!.showModal();
    setOpen(true);
    setPicked(start);
    links()[start].focus();
  };

  const steer = (e: KeyboardEvent) => {
    const all = links();
    const at = all.indexOf(document.activeElement as HTMLAnchorElement);
    const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? all.length - 1 : at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      all[(to + all.length) % all.length].focus();
    } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      all[Number(e.key) - 1]?.click();
    }
  };

  return (
    <>
      <a href={home ? "#about" : `#${page.slice(1)}`} className="button fixed top-3 left-3 z-50 -translate-y-24 bg-coat text-page focus:translate-y-0">
        Skip to content
      </a>

      <header className="site-head" data-solid={here > 0 || !home || undefined}>
        <a href={menu[0].href} className="site-name">
          {person.name}
        </a>
        <nav aria-label="Main">
          {menu.map(({ title, href }) => (
            <a key={title} href={href} aria-current={href !== at ? undefined : home ? "location" : "page"} className="head-link">
              {title}
            </a>
          ))}
        </nav>
        <a href={`mailto:${person.email}`} className="site-mail head-link">
          Email me
        </a>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={here ? `Index ${here}, now at ${sections[here - 1].title}` : home ? "Index, now at the start" : "Index"}
          onClick={show}
          className="head-link needs-script cursor-pointer"
        >
          Index
          {here > 0 && <span className="tabular-nums opacity-60 max-[899px]:hidden"> {here}</span>}
        </button>
      </header>

      <dialog ref={dialog} className="index" aria-label="Index" onClose={() => setOpen(false)} onKeyDown={steer}>
        <div className="gutter flex min-h-full flex-col pb-[calc(100lvh-100dvh)]">
          <button type="button" onClick={() => dialog.current!.close()} className="head-link mt-[clamp(0.6rem,1.8svh,1rem)] ml-auto shrink-0 cursor-pointer">
            Close <kbd className="font-sans text-[0.9rem] text-steel max-[899px]:hidden">Esc</kbd>
          </button>
          <nav aria-label="Sections" className="my-auto pb-[6svh]">
            <ol ref={list}>
              {sections.map((section, i) => (
                <li key={section.id} style={{ "--off": Math.min(Math.abs(i - picked), 3) } as React.CSSProperties}>
                  <a
                    href={`/#${section.id}`}
                    aria-current={here === i + 1 ? "location" : undefined}
                    onFocus={() => setPicked(i)}
                    onPointerEnter={() => setPicked(i)}
                    onClick={() => {
                      dialog.current!.close();
                      carryOn(section.id);
                    }}
                    className="index-row"
                  >
                    <span className="w-[1.6em] shrink-0 text-[clamp(1rem,1.2vw,1.2rem)] font-medium text-silver tabular-nums">{i + 1}</span>
                    <span className="display text-[min(8.6svh,6.4vw)] max-[899px]:text-[min(6.2svh,7.6vw)]">{section.title}</span>
                    <span className="index-note">{section.note}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </dialog>
    </>
  );
}

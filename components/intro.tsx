"use client";

import { useEffect, useRef } from "react";
import { person } from "@/lib/content";
import { canRender3d, play } from "@/lib/particles";

const [firstName] = person.name.split(" ");

/** The name, written in dust, comes down to its place on the first screen while the rest of the dust becomes the portrait. A click, a tap or a key opens the page at once. */
export function Intro({ onEnd }: { onEnd: () => void }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current!;
    const title = document.querySelector<HTMLElement>(".hero-word")!;
    const photo = [...document.querySelectorAll<HTMLImageElement>(".hero-photo img")].find((img) => img.offsetParent)!;
    const look = getComputedStyle(el);
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    // Not wanted, too late, or on the way back to a place further down.
    if (look.display === "none" || look.opacity !== "1" || visit?.type === "back_forward" || !canRender3d()) return onEnd();
    el.dataset.on = "";
    const began = performance.now();

    let stop = () => 0;
    let timer = 0;
    const open = (seconds: number) => {
      if (timer) return;
      el.style.transitionDuration = `${seconds}s`;
      el.dataset.open = "";
      timer = window.setTimeout(onEnd, seconds * 1000);
    };
    const now = () => open(0.35);
    const skip = (e: Event) => {
      // Not for the second half of a double click on "Home", nor for the keys of a screenshot or a reload.
      if (performance.now() - began < 600 || (e instanceof KeyboardEvent && !["Escape", "Enter", " ", "Tab", "ArrowDown", "PageDown"].includes(e.key))) return;
      now();
    };
    // Scrolling waits. A finger resting on a trackpad is enough to scroll a little, and so is the last page still gliding.
    // A reload would also go back to where the visitor was, away from the first screen.
    const hold = () => {
      // A link to a section hides the intro, so the page goes there.
      if (look.display === "none") {
        // At once: React only cleans up after the element is gone, and by then it no longer counts as hidden.
        removeEventListener("scroll", hold);
        onEnd();
      } else if (!timer) scrollTo({ top: 0, behavior: "instant" });
    };
    addEventListener("scroll", hold);
    hold();
    const signs = ["pointerdown", "keydown"];
    signs.forEach((sign) => addEventListener(sign, skip));

    const run = () => {
      if (timer) return;
      try {
        stop = play(el, firstName, title, photo, () => open(0.9), stop());
      } catch (error) {
        console.error(error);
        now();
      }
    };
    // Browsers often fold a bar away just after a page opens. The film then goes on in the new size.
    let settling = 0;
    const resized = () => {
      clearTimeout(settling);
      settling = window.setTimeout(run, 120);
    };

    let gone = false;
    const begin = () => {
      if (gone) return;
      run();
      addEventListener("resize", resized);
    };
    const font = document.fonts.load(`480 semi-expanded 100px ${getComputedStyle(title).fontFamily}`);
    Promise.race([font, new Promise((r) => setTimeout(r, 900))]).then(begin, begin);

    return () => {
      gone = true;
      stop();
      clearTimeout(timer);
      clearTimeout(settling);
      removeEventListener("resize", resized);
      removeEventListener("scroll", hold);
      signs.forEach((sign) => removeEventListener(sign, skip));
    };
  }, [onEnd]);

  return <div ref={box} className="intro" />;
}

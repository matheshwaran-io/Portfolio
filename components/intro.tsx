"use client";

import { useEffect, useRef } from "react";
import { person } from "@/lib/content";
import { canRender3d, play } from "@/lib/particles";

const [firstName] = person.name.split(" ");

/** The name and then the title, written in dust over the first screen before it opens. Any click, key or scroll opens it at once. */
export function Intro({ onEnd }: { onEnd: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const skip = useRef(() => {});

  useEffect(() => {
    const el = box.current!;
    const title = document.querySelector<HTMLElement>(".hero-word")!;
    const photo = document.querySelector<HTMLImageElement>(".hero-photo")!;
    const look = getComputedStyle(el);
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    // Not wanted, too late, or the visitor is not at the start of the page.
    if (look.display === "none" || look.opacity !== "1" || scrollY > 0 || visit?.type === "back_forward" || !canRender3d()) return onEnd();
    el.dataset.on = "";

    let stop = () => 0;
    let timer = 0;
    const open = (seconds: number) => {
      if (timer) return;
      el.style.transitionDuration = `${seconds}s`;
      el.dataset.open = "";
      timer = window.setTimeout(onEnd, seconds * 1000);
    };
    const now = () => open(0.35);
    skip.current = now;
    const signs = ["pointerdown", "keydown", "wheel", "scroll"];
    signs.forEach((sign) => addEventListener(sign, now, { passive: true }));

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
      signs.forEach((sign) => removeEventListener(sign, now));
    };
  }, [onEnd]);

  return (
    <div ref={box} className="intro">
      <button type="button" className="head-link cursor-pointer" onClick={() => skip.current()}>
        Skip intro
      </button>
    </div>
  );
}

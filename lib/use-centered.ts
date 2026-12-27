"use client";

import { useEffect, useState } from "react";

/** Position, among the elements matching `selector`, of the one crossing the middle of the viewport. */
export function useCentered(selector: string) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const items = [...document.querySelectorAll(selector)];
    const inside = new Set<Element>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inside.add(e.target);
          else inside.delete(e.target);
        }
        // Sections overlap while one slides over another; the later one is on top.
        const top = items.findLastIndex((el) => inside.has(el));
        if (top >= 0) setActive(top);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    items.forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [selector]);

  return active;
}

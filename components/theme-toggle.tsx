"use client";

import { useEffect } from "react";
import { getTheme, useTheme } from "@/lib/theme";

/** The other theme opens as a circle from this button. */
export function ThemeToggle() {
  const theme = useTheme();
  const other = theme === "light" ? "dark" : "light";

  // The bars of a phone's browser take this colour.
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--color-page"));
  }, [theme]);

  const turn = async (button: HTMLElement) => {
    const root = document.documentElement;
    // Twice in a row, the first may still be waiting for its pictures.
    const next = getTheme() === "light" ? "dark" : "light";
    const change = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {
        // Without storage the choice lasts as long as the page.
      }
    };
    // Pictures of the other theme have not been needed yet. Waiting a moment for them is better than an empty place.
    const pictures = [...document.querySelectorAll<HTMLImageElement>(next === "light" ? ".by-day" : ".by-night")].filter((img) => !img.closest("section")?.matches("#contact"));
    pictures.forEach((img) => (img.loading = "eager"));
    await Promise.race([Promise.allSettled(pictures.map((img) => img.decode())), new Promise((r) => setTimeout(r, 500))]);
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    const { left, top, width, height } = button.getBoundingClientRect();
    root.style.setProperty("--from", `${left + width / 2}px ${top + height / 2}px`);
    root.dataset.turning = "";
    document.startViewTransition(change).finished.finally(() => delete root.dataset.turning);
  };

  return (
    <button type="button" className="site-theme needs-script" aria-label={`Switch to ${other} mode`} title={`Switch to ${other} mode`} onClick={(e) => turn(e.currentTarget)}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <mask id="moon">
          <rect width="24" height="24" fill="#fff" />
          <circle cx="26" cy="4" r="8" fill="#000" />
        </mask>
        <circle cx="12" cy="12" r="5" fill="currentColor" mask="url(#moon)" />
        <path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M19.2 4.8l-1.7 1.7M6.5 17.5l-1.7 1.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  );
}

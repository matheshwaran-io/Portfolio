"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { clamp } from "@/lib/glasses";
import { canRender3d } from "@/lib/particles";
import { Guard } from "./guard";
import { Intro } from "./intro";

const FilmScene = dynamic(() => import("./film-scene"), { ssr: false });

/** The pinned first screen. Shows the portrait at once, and hands over to the 3D scene when that is ready. */
export function HeroFilm({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const live = useRef(false);
  const [intro, setIntro] = useState(true);
  const [scene, setScene] = useState<{ lite: boolean; tall: boolean } | null>(null);
  const [view, setView] = useState<"still" | "live" | "flat">("still");

  const paint = useCallback((p: number) => {
    const el = stage.current!;
    el.style.setProperty("--p", p.toFixed(4));
    el.dataset.beat = p < 0.085 ? "rest" : p < 0.6 ? "turn" : p < 0.9 ? "view" : "on";
  }, []);
  const onIntroEnd = useCallback(() => setIntro(false), []);
  const onReady = useCallback(() => {
    live.current = true;
    setView("live");
  }, []);
  const onFail = useCallback(() => {
    live.current = false;
    setScene(null);
    setView("flat");
    paint(progress.current);
  }, [paint]);

  useEffect(() => {
    const el = stage.current!;
    const track = el.parentElement!;
    const read = () => {
      // One screen of the track is for the next section to slide over the last frame.
      const room = track.offsetHeight - 2 * el.offsetHeight;
      // Not pinned means less motion was asked for: the film stays on its first frame.
      const pinned = getComputedStyle(el).position === "sticky" && room > 1;
      progress.current = pinned ? clamp(-track.getBoundingClientRect().top / room) : 0;
      if (!live.current) paint(progress.current);
    };
    read();
    addEventListener("scroll", read, { passive: true });
    addEventListener("resize", read);
    return () => {
      removeEventListener("scroll", read);
      removeEventListener("resize", read);
    };
  }, [paint]);

  useEffect(() => {
    if (intro) return;
    // The words and the portrait come first: 3D is only fetched once the page has loaded and gone quiet.
    const start = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (!canRender3d()) return setView("flat");
      setScene({ lite: matchMedia("(max-width: 899px), (pointer: coarse)").matches, tall: upright.matches });
    };
    const upright = matchMedia("(max-aspect-ratio: 85/100)");
    const turned = () => setScene((now) => now && { ...now, tall: upright.matches });
    upright.addEventListener("change", turned);
    const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200));
    if (document.readyState === "complete") idle();
    else addEventListener("load", idle, { once: true });
    return () => {
      removeEventListener("load", idle);
      upright.removeEventListener("change", turned);
    };
  }, [intro]);

  return (
    <>
      {intro && <Intro onEnd={onIntroEnd} />}
      <div ref={stage} className="stage" data-stage data-view={view} data-beat="rest">
        {/* The 3D scene lays itself over this exact box. */}
        <div ref={photo} className="hero-photo">
          {(["night", "day"] as const).map((time) => {
            const src = `/hero/portrait-${time === "day" ? "day-" : ""}`;
            return (
              // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
              <img
                key={time}
                className={`by-${time}`}
                src={`${src}1760.avif`}
                srcSet={`${src}960.avif 960w, ${src}1760.avif 1760w`}
                sizes="(max-aspect-ratio: 85/100) min(148vw, 82svh), min(112svh, 76vw)"
                alt="Matheshwaran R in a black suit and silver glasses, looking at the camera"
                width={1760}
                height={1760}
                fetchPriority={time === "night" ? "high" : undefined}
                loading={time === "day" ? "lazy" : undefined}
              />
            );
          })}
        </div>
        {scene && (
          <Guard onFail={onFail}>
            <div className="film">
              <FilmScene progress={progress} photo={photo} {...scene} onFrame={paint} onReady={onReady} onFail={onFail} />
            </div>
          </Guard>
        )}
        {children}
      </div>
    </>
  );
}

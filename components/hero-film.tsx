"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { clamp } from "@/lib/glasses";

const FilmScene = dynamic(() => import("./film-scene"), { ssr: false });

/** WebGL drawn by the processor takes every core it can get. Some browsers admit to it, others only show it in the name. */
function canRender3d() {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

/** The film is an extra: if it fails to load or to draw, the page has to carry on without it. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The pinned first screen. Shows the portrait at once, and hands over to the 3D scene when that is ready. */
export function HeroFilm({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const progress = useRef(0);
  const live = useRef(false);
  const [scene, setScene] = useState<{ lite: boolean; tall: boolean } | null>(null);
  const [view, setView] = useState<"still" | "live" | "flat">("still");

  const paint = useCallback((p: number) => {
    const el = stage.current!;
    el.style.setProperty("--p", p.toFixed(4));
    el.dataset.beat = p < 0.085 ? "rest" : p < 0.6 ? "turn" : p < 0.9 ? "view" : "on";
  }, []);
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
  }, []);

  return (
    <div ref={stage} className="stage" data-stage data-view={view} data-beat="rest">
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the 3D scene lays itself over this exact box */}
      <img
        ref={photo}
        className="hero-photo"
        src="/hero/portrait-1760.avif"
        srcSet="/hero/portrait-960.avif 960w, /hero/portrait-1760.avif 1760w"
        sizes="(max-aspect-ratio: 85/100) min(148vw, 82svh), min(112svh, 76vw)"
        alt="Matheshwaran R in a black suit and silver glasses, looking at the camera"
        width={1760}
        height={1760}
        fetchPriority="high"
      />
      {scene && (
        <Guard onFail={onFail}>
          <div className="film">
            <FilmScene progress={progress} photo={photo} {...scene} onFrame={paint} onReady={onReady} onFail={onFail} />
          </div>
        </Guard>
      )}
      {children}
    </div>
  );
}

"use client";

import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { clamp, LENS_H } from "@/lib/glasses";

export type Point = { x: number; y: number };
export type LensHandle = { go: (stop: number) => void };

/** Where everything goes when the middle of the lens is at (x, y), in shares of the picture. */
const pose = ({ x, y }: Point) => ({
  // A picture wider than its window slides along with the lens.
  sheet: `translate(clamp(100cqw - var(--w), 50cqw - var(--w) * ${x}, 0px), clamp(var(--window) - var(--h), var(--window) / 2 - var(--h) * ${y}, 0px))`,
  lens: `translate(calc(var(--w) * ${x} - var(--lens) / 2), calc(var(--h) * ${y} - var(--lens) * ${LENS_H / 2}))`,
  rim: `translate(calc(var(--w) * ${x} - var(--lens) * 0.58), calc(var(--h) * ${y} - var(--lens) * 0.485))`,
  behind: `translate(calc(var(--lens) / 2 - var(--w) * var(--zoom, 1) * ${x}), calc(var(--lens) * ${LENS_H / 2} - var(--h) * var(--zoom, 1) * ${y}))`,
});

type LensPlateProps = {
  ref?: Ref<LensHandle>;
  picture: ReactNode;
  /** What shows through the lens. It lies exactly behind the picture, `--zoom` times as large. */
  children: ReactNode;
  /** Places worth looking at. The lens starts at the first and rests at the last one it was near. */
  stops: Point[];
  onStop?: (stop: number) => void;
  /** Height of the picture for a width of 1. */
  ratio: number;
  className?: string;
};

/** A picture with one lens of the glasses lying on it. The lens follows the pointer or a finger and shows what is behind. */
export function LensPlate({ ref, picture, children, stops, onStop, ratio, className = "" }: LensPlateProps) {
  const plate = useRef<HTMLDivElement>(null);
  const go = useRef<LensHandle["go"]>(() => {});
  useImperativeHandle(ref, () => ({ go: (stop) => go.current(stop) }), []);

  useEffect(() => {
    const el = plate.current!;
    const parts = Object.fromEntries([...el.querySelectorAll<HTMLElement>("[data-part]")].map((n) => [n.dataset.part!, n]));
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let now: Point = stops[0];
    let goal = now;
    let rate = 6;
    let frame = 0;
    let last = 0;
    let rest = 0;
    let grip: { x: number; at: Point } | null = null;

    const place = () => {
      for (const [part, transform] of Object.entries(pose(now))) parts[part].style.transform = transform;
    };
    const tick = (time: number) => {
      const step = calm.matches ? 1 : 1 - Math.exp(-Math.min((time - last) / 1000, 1 / 30) * rate);
      last = time;
      now = { x: now.x + (goal.x - now.x) * step, y: now.y + (goal.y - now.y) * step };
      const there = Math.hypot(goal.x - now.x, goal.y - now.y) < 0.0004;
      if (there) now = goal;
      place();
      frame = there ? 0 : requestAnimationFrame(tick);
    };
    const head = (to: Point, speed: number) => {
      goal = to;
      rate = speed;
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const home = () => head(stops[rest], 6);
    go.current = (stop) => {
      rest = stop;
      home();
    };

    const follow = (to: Point, speed: number) => {
      head(to, speed);
      const far = stops.map((stop) => Math.hypot(stop.x - to.x, (stop.y - to.y) * ratio));
      const near = far.indexOf(Math.min(...far));
      if (near === rest || far[near] > 0.17) return;
      rest = near;
      onStop?.(near);
    };
    /** On a small screen the picture is wider than its window. */
    const wide = () => parts.sheet.offsetWidth > el.clientWidth + 1;
    const move = (e: PointerEvent) => {
      const box = parts.sheet.getBoundingClientRect();
      const mouse = e.pointerType === "mouse";
      if (mouse || !wide()) {
        // Held a little above a finger, which would otherwise cover what it points at.
        const y = e.clientY - box.top - (mouse ? 0 : 60);
        return follow({ x: clamp((e.clientX - box.left) / box.width), y: clamp(y / box.height) }, 14);
      }
      // There a finger pulls it along under the lens. Up and down still scroll the page,
      // so the height of the lens is read off the line between the stops.
      if (!grip) return;
      const x = clamp(grip.at.x - (e.clientX - grip.x) / box.width, 0.12, 0.88);
      const after = stops.findIndex((stop) => stop.x > x);
      const b = stops.at(after)!;
      const a = after > 0 ? stops[after - 1] : b;
      follow({ x, y: a === b ? b.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x) }, 18);
    };
    const press = (e: PointerEvent) => {
      grip = { x: e.clientX, at: now };
    };
    const leave = (e: PointerEvent) => {
      grip = null;
      // Let go, a wide picture settles on the nearest stop. Otherwise the lens stays where a finger put it, for reading.
      if (e.pointerType === "mouse" || wide()) home();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", press);
    el.addEventListener("pointerup", leave);
    el.addEventListener("pointercancel", leave);
    el.addEventListener("pointerleave", leave);

    // When the picture is first seen, the lens glides from the last place to the first, which shows that it moves.
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        home();
      },
      { threshold: 0.35 },
    );
    if (!calm.matches && el.getBoundingClientRect().top > innerHeight) {
      now = stops.at(-1)!;
      place();
      seen.observe(el);
    }

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", press);
      el.removeEventListener("pointerup", leave);
      el.removeEventListener("pointercancel", leave);
      el.removeEventListener("pointerleave", leave);
    };
  }, [stops, onStop, ratio]);

  const first = pose(stops[0]);
  return (
    <div className={`plate ${className}`} style={{ "--ratio": ratio } as React.CSSProperties}>
      <div ref={plate} className="plate-window">
        <div data-part="sheet" className="sheet" style={{ transform: first.sheet }}>
          {picture}
          <div data-part="lens" className="lens" style={{ transform: first.lens }} aria-hidden>
            <div data-part="behind" className="behind" style={{ transform: first.behind }}>
              {children}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- one small picture, already compressed */}
          <img data-part="rim" className="rim" style={{ transform: first.rim }} src="/work/rim.avif" alt="" width={1160} height={970} loading="lazy" draggable={false} />
        </div>
      </div>
    </div>
  );
}

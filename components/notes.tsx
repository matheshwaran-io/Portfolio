"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { clamp, ramp } from "@/lib/glasses";

/** How each note leans while it lies in the pile, in degrees, and which part of the scroll takes it out. */
const pile = [
  { lean: -5.5, from: 0.04, to: 0.46 },
  { lean: 4, from: 0.3, to: 0.8 },
  { lean: -2, from: 0.36, to: 0.8 },
];

/**
 * Notes on a wall. They wait in one pile, are dealt to their places as the page scrolls, and hang there from their pins:
 * the pointer makes them swing, and a note that is pulled away springs back. Without motion they simply hang.
 */
export function Notes({ children }: { children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = list.current!;
    const wall = ul.closest("section")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    // Everything is measured from the place the note has on the page: where it is, where it wants to be, and how fast it moves.
    const notes = [...ul.children].map((li, i) => ({ ...pile[i % pile.length], li: li as HTMLElement, el: li.firstElementChild as HTMLElement, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, tx: 0, ty: 0, tr: 0 }));
    type Note = (typeof notes)[number];
    let held: { note: Note; fromX: number; fromY: number; x: number; y: number } | null = null;
    let seen = false;
    let frame = 0;
    let last = 0;

    const aim = () => {
      const [first, middle] = notes;
      const row = first.li.offsetTop === middle.li.offsetTop;
      const { top, height } = wall.getBoundingClientRect();
      const room = height - ul.parentElement!.offsetHeight;
      // Pinned, the scroll deals them. Otherwise it is their own way up the screen. For the keyboard they are all out.
      const p = ul.contains(document.activeElement) ? 1 : room > 1 ? clamp(-top / room) : clamp((innerHeight * 0.85 - ul.getBoundingClientRect().top) / (innerHeight * 0.5));
      let above = first.li.offsetTop;
      notes.forEach((note, i) => {
        const { li } = note;
        // Side by side, the first goes left, then the others go right, and one stays where the pile was. In a column each comes out from under the one before.
        const t = row ? ramp(p, note.from, note.to) : !i || p === 1 ? 1 : ramp(innerHeight - li.getBoundingClientRect().top, innerHeight * 0.06, innerHeight * 0.45);
        note.tx = row ? (1 - t) * (middle.li.offsetLeft - li.offsetLeft) : 0;
        note.ty = row ? -Math.sin(Math.PI * t) * (i === 1 ? 0 : 60) : (1 - t) * (above - li.offsetTop);
        note.tr = (1 - t) * note.lean;
        above = li.offsetTop + note.ty;
      });
    };

    const show = ({ el, x, y, r }: Note) => {
      el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      el.style.transform = `rotate(${r.toFixed(3)}deg)`;
    };

    const move = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      aim();
      let still = !held;
      for (const note of notes) {
        const hand = held?.note === note ? held : null;
        const [pull, drag] = hand ? [600, 42] : [90, 13];
        const ax = ((hand?.x ?? note.tx) - note.x) * pull - note.vx * drag;
        const ay = ((hand?.y ?? note.ty) - note.y) * pull - note.vy * drag;
        note.vx += ax * dt;
        note.vy += ay * dt;
        note.x += note.vx * dt;
        note.y += note.vy * dt;
        // It hangs from its pin: when the pin moves sideways, the paper stays behind and swings.
        note.vr += (clamp(ax, -9000, 9000) * 0.022 + (note.tr - note.r) * 75 - note.vr * 4) * dt;
        note.r = clamp(note.r + note.vr * dt, -28, 28);
        still &&= Math.abs(note.vx) + Math.abs(note.vy) + Math.abs(note.vr) + Math.abs(note.tx - note.x) + Math.abs(note.ty - note.y) + Math.abs(note.tr - note.r) < 0.3;
        show(note);
      }
      frame = seen && !still ? requestAnimationFrame(move) : 0;
    };

    const wake = () => {
      if (frame || !seen) return;
      last = performance.now();
      frame = requestAnimationFrame(move);
    };

    const touched = (event: Event) => notes.find(({ el }) => el.contains(event.target as Node));
    const over = (event: PointerEvent) => {
      if (held) {
        held.x = event.clientX - held.fromX;
        held.y = event.clientY - held.fromY;
      } else if (event.pointerType === "mouse") {
        const note = touched(event);
        if (!note) return;
        const box = note.el.getBoundingClientRect();
        // The further down it is touched, the more it swings.
        note.vr -= clamp(event.movementX, -30, 30) * clamp((event.clientY - box.top) / box.height) * 1.1;
      }
      wake();
    };
    const grab = (event: PointerEvent) => {
      const note = touched(event);
      if (!note || event.button || (event.target as Element).closest("a")) return;
      held = { note, fromX: event.clientX - note.x, fromY: event.clientY - note.y, x: note.x, y: note.y };
      note.el.dataset.held = "";
      note.el.setPointerCapture(event.pointerId);
      wake();
    };
    const drop = () => {
      if (held) delete held.note.el.dataset.held;
      held = null;
    };

    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting && !calm.matches;
      if (!seen) return;
      // Coming into view, they are where the scroll wants them. Nothing flies in late.
      aim();
      for (const note of notes) show(Object.assign(note, { x: note.tx, y: note.ty, r: note.tr, vx: 0, vy: 0, vr: 0 }));
    });
    watch.observe(wall);
    const events = new AbortController();
    const { signal } = events;
    addEventListener("scroll", wake, { passive: true, signal });
    addEventListener("resize", wake, { signal });
    ul.addEventListener("focusin", wake, { signal });
    ul.addEventListener("pointermove", over, { signal });
    ul.addEventListener("pointerdown", grab, { signal });
    for (const end of ["pointerup", "pointercancel", "lostpointercapture"]) ul.addEventListener(end, drop, { signal });
    return () => {
      watch.disconnect();
      events.abort();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <ul ref={list}>{children}</ul>;
}

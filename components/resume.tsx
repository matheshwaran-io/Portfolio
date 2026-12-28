"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { flushSync } from "react-dom";
import { person } from "@/lib/content";
import { LensPlate, type LensHandle } from "./lens-plate";

/** The parts of the sheet, and where the lens lies to read each one. */
const parts = [
  { title: "Summary", x: 0.2, y: 0.165 },
  { title: "Experience", x: 0.2, y: 0.25 },
  { title: "Projects", x: 0.2, y: 0.37 },
  { title: "Skills", x: 0.2, y: 0.685 },
  { title: "Education", x: 0.2, y: 0.79 },
  { title: "Training", x: 0.2, y: 0.9 },
];

/** Opens the resume over the page it stands on. Without scripts, and with a key held for a new tab, it is a plain link to the PDF. */
export const ResumeLink = (props: ComponentProps<"a">) => <a href="/resume.pdf" data-resume="" aria-haspopup="dialog" {...props} />;

/** The resume as a sheet of paper under one lens of the glasses. A click brings it close enough to read as it is. */
export function Resume({ picture }: { picture: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const lens = useRef<LensHandle>(null);
  /** When it last opened or closed. The link and "Close" lie in the same corner, so the second half of a double click would undo the first. */
  const changed = useRef(-1000);
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState(false);
  const [at, setAt] = useState(0);

  useEffect(() => {
    let link: HTMLElement | null = null;
    const show = (e: MouseEvent) => {
      const pressed = (e.target as Element).closest<HTMLElement>("[data-resume]");
      if (!pressed || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (e.timeStamp - changed.current < 500) return;
      changed.current = e.timeStamp;
      link = pressed;
      flushSync(() => setOpen(true));
      dialog.current!.showModal();
      // Otherwise "Close" has it, and Safari frames it even after a tap.
      dialog.current!.focus();
    };
    // Safari does not focus a link that is clicked, so it would not find the way back by itself.
    const back = () => link?.focus({ preventScroll: true });
    const el = dialog.current!;
    document.addEventListener("click", show);
    el.addEventListener("close", back);
    return () => {
      document.removeEventListener("click", show);
      el.removeEventListener("close", back);
    };
  }, []);

  const onClose = () => {
    changed.current = performance.now();
    setOpen(false);
    setNear(false);
    setAt(0);
  };

  /** Closer, or back to the whole page, with the given point of the sheet staying in view. */
  const move = (x: number, y: number) => {
    const change = () => {
      flushSync(() => setNear(!near));
      const view = stage.current!;
      const sheet = paper.current!;
      view.scrollTo({ left: x * sheet.offsetWidth - view.clientWidth / 2, top: y * sheet.offsetHeight - view.clientHeight * 0.4, behavior: "instant" });
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) change();
    else document.startViewTransition(change);
  };

  const pick = (i: number) => {
    setAt(i);
    if (near) stage.current!.scrollTo({ top: (parts[i].y - 0.045) * paper.current!.offsetHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    else lens.current!.go(i);
  };

  /** From -1 to 1, how far the pointer is from the middle of the window. The sheet leans that way. */
  const lean = (x: number, y: number) => {
    paper.current?.style.setProperty("--x", x.toFixed(3));
    paper.current?.style.setProperty("--y", y.toFixed(3));
  };

  return (
    <dialog ref={dialog} tabIndex={-1} className="resume" aria-label="RESUME" data-near={near || undefined} onClose={onClose}>
      {open && (
        <>
          <div className="resume-bar gutter">
            <p>
              RESUME <span className="text-steel">{person.name}</span>
            </p>
            <button type="button" onClick={(e) => e.timeStamp - changed.current > 500 && dialog.current!.close()} className="head-link cursor-pointer">
              Close <kbd className="font-sans text-[0.9rem] text-steel max-[899px]:hidden">Esc</kbd>
            </button>
          </div>

          <ul className="resume-parts gutter" aria-label="Parts of the resume">
            {parts.map(({ title }, i) => (
              <li key={title}>
                <button type="button" aria-pressed={!near && i === at} onClick={() => pick(i)}>
                  {title}
                </button>
              </li>
            ))}
          </ul>

          <div
            ref={stage}
            className="resume-stage"
            onClick={(e) => e.target === e.currentTarget && dialog.current!.close()}
            onPointerMove={(e) => e.pointerType === "mouse" && lean((2 * e.clientX) / innerWidth - 1, (2 * e.clientY) / innerHeight - 1)}
            onPointerLeave={() => lean(0, 0)}
          >
            <div
              ref={paper}
              className="resume-paper"
              onClick={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                move((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
              }}
            >
              <LensPlate
                ref={lens}
                stops={parts}
                onStop={setAt}
                ratio={3111 / 2200}
                className="resume-plate"
                // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
                picture={<img src={picture} alt={`Resume of ${person.name}, ${person.role}. The PDF below holds it as text.`} width={2200} height={3111} draggable={false} />}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- the same picture, larger */}
                <img src={picture} alt="" width={2200} height={3111} className="size-full" />
              </LensPlate>
            </div>
          </div>

          <div className="resume-end gutter">
            <a href="/resume/download" download={person.resumeFile} className="button bg-snow text-page hover:bg-silver">
              Download PDF
            </a>
            {/* Some apps let nothing be saved from the browser inside them. There the file can still be read. */}
            <a href="/resume.pdf" className="button border border-edge hover:border-snow">
              Open PDF
            </a>
            <button type="button" onClick={() => move(0, parts[at].y)} className="button border border-edge hover:border-snow">
              {near ? "Whole page" : "Read it large"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { flushSync } from "react-dom";
import { person } from "@/lib/content";

/** The parts of the sheet, and how far down each one begins, as a share of its height. */
const parts = [
  { title: "Summary", y: 0.085 },
  { title: "Experience", y: 0.153 },
  { title: "Projects", y: 0.29 },
  { title: "Skills", y: 0.63 },
  { title: "Education", y: 0.754 },
  { title: "Training", y: 0.853 },
];

/** Opens the resume over the page it stands on. Without scripts, and with a key held for a new tab, it is a plain link to the PDF. */
export const ResumeLink = (props: ComponentProps<"a">) => <a href="/resume.pdf" data-resume="" aria-haspopup="dialog" {...props} />;

/** The resume as a sheet of paper. A click on it, or on the name of a part, brings it close enough to read. */
export function Resume({ picture }: { picture: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  /** When it last opened or closed. The link and "Close" lie in the same corner, so the second half of a double click would undo the first. */
  const changed = useRef(-1000);
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState(false);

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
  };

  /** Closer, or back to the whole page. The given point of the sheet comes to lie `from` the top of the window, as a share of its height. */
  const move = (x: number, y: number, from = 0.4) => {
    const change = () => {
      flushSync(() => setNear(!near));
      const view = stage.current!;
      const sheet = paper.current!;
      view.scrollTo({ left: x * sheet.offsetWidth - view.clientWidth / 2, top: y * sheet.offsetHeight - view.clientHeight * from, behavior: "instant" });
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) change();
    else document.startViewTransition(change);
  };

  const pick = (y: number) => {
    if (near) stage.current!.scrollTo({ top: y * paper.current!.offsetHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    else move(0, y, 0);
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
            {parts.map(({ title, y }) => (
              <li key={title}>
                <button type="button" onClick={() => pick(y)}>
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
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
              <img src={picture} alt={`Resume of ${person.name}, ${person.role}. The PDF below holds it as text.`} width={2200} height={3111} draggable={false} />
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
            <button type="button" onClick={() => move(0, 0)} className="button border border-edge hover:border-snow">
              {near ? "Whole page" : "Read it large"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

"use client";

import { useRef, useState } from "react";
import { person } from "@/lib/content";

type ResumeActionsProps = {
  /** Compact inline style for rows and footers; button style for primary CTAs. */
  variant?: "inline" | "buttons";
  /** Text for the modal trigger. */
  viewLabel?: string;
  /** Text for the PDF download link. */
  downloadLabel?: string;
};

/** Opens the résumé PDF in an in-page preview modal and offers a direct PDF download. */
export function ResumeActions({ variant = "inline", viewLabel = "View résumé", downloadLabel = "Download PDF" }: ResumeActionsProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const show = () => {
    setOpen(true);
    dialog.current!.showModal();
  };

  const close = () => dialog.current!.close();

  const onClose = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <>
      <span className={`resume-actions ${variant === "buttons" ? "resume-actions-buttons" : ""}`}>
        <button
          ref={trigger}
          type="button"
          onClick={show}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={variant === "buttons" ? "button bg-ink text-paper hover:opacity-90 needs-script" : "link needs-script cursor-pointer"}
        >
          {viewLabel}
        </button>
        {/* In place of the button without JavaScript and on touch screens. */}
        <a href="/resume.pdf" className="link resume-direct">
          {viewLabel}
        </a>
        <a
          href="/resume.pdf"
          download={person.resumeFile}
          className={variant === "buttons" ? "button border border-ink/25 text-ink hover:border-ink" : "link"}
        >
          {downloadLabel}
        </a>
      </span>

      <dialog ref={dialog} className="resume-dialog" aria-label="Résumé preview" onClose={onClose}>
        <div className="resume-bar gutter">
          <div className="resume-bar-title">
            <span className="font-[560] tracking-[-0.02em]">Résumé</span>
            <span className="text-steel">{person.name} · PDF</span>
          </div>
          <div className="resume-bar-actions">
            <a href="/resume.pdf" target="_blank" rel="noopener" className="head-link">
              Open in tab
            </a>
            <a href="/resume.pdf" download={person.resumeFile} className="head-link">
              Download PDF
            </a>
            <button type="button" onClick={close} className="head-link cursor-pointer">
              Close <kbd className="font-sans text-[0.9rem] text-steel max-[899px]:hidden">Esc</kbd>
            </button>
          </div>
        </div>
        <div className="resume-frame-wrap gutter">
          {open && <iframe src="/resume.pdf#navpanes=0&view=FitH" title={`${person.name}, ${person.role} résumé`} className="resume-frame" />}
          <p className="resume-fallback text-steel">
            If your browser does not display embedded PDFs,{" "}
            <a href="/resume.pdf" target="_blank" rel="noopener" className="link text-snow">
              open the PDF directly
            </a>{" "}
            or{" "}
            <a href="/resume.pdf" download={person.resumeFile} className="link text-snow">
              download it
            </a>
            .
          </p>
        </div>
      </dialog>
    </>
  );
}

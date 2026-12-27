"use client";

import { useRef, useState } from "react";
import { person } from "@/lib/content";
import { mailto, message, topics, type Topic } from "@/lib/message";
import { ResumeActions } from "./resume-viewer";

export function Contact({ hasResume }: { hasResume: boolean }) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [topic, setTopic] = useState<Topic>(topics[0]);
  const [note, setNote] = useState("");
  const address = useRef<HTMLSpanElement>(null);
  const send = useRef<HTMLAnchorElement>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setNote("Copied");
    } catch {
      // Without access to the clipboard, leave the address selected so it can be copied by hand.
      getSelection()!.selectAllChildren(address.current!);
      setNote("Selected, now copy it");
    }
    setTimeout(() => setNote(""), 2500);
  };

  return (
    <section id="contact" tabIndex={-1} aria-labelledby="contact-title" className="contact">
      <div className="gutter">
        <h2 id="contact-title" className="display focus-in">
          Now, your side.
        </h2>
        <div className="contact-body">
          {/* eslint-disable-next-line @next/next/no-img-element -- a still from the 3D scene, already compressed */}
          <img src="/hero/glasses.avif" alt="" width={2000} height={1000} loading="lazy" className="contact-glasses" />
          <div className="letter" role="group" aria-label="Write to me">
            <p onKeyDown={(e) => e.key === "Enter" && (e.target as Element).matches("input") && send.current!.click()}>
              Hi Matheshwaran, I&rsquo;m{" "}
              <input aria-label="Your name" placeholder="your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /> from{" "}
              <input aria-label="Your company" placeholder="your company" autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={60} />. I&rsquo;d
              like to talk to you about{" "}
              <select aria-label="What it is about" value={topic} onChange={(e) => setTopic(e.target.value as Topic)}>
                {topics.map((each) => (
                  <option key={each}>{each}</option>
                ))}
              </select>
            </p>
            <div className="letter-actions">
              <a ref={send} href={mailto(person.email, message(name, company, topic))} className="button bg-snow text-page hover:bg-white">
                Open as an email
              </a>
              <p>
                <span ref={address}>{person.email}</span>{" "}
                <button type="button" onClick={copy} className="link needs-script min-h-11 cursor-pointer px-2">
                  <span aria-live="polite">{note || "Copy"}</span>
                </button>
                <span className="contact-meta block text-silver">
                  <a href={person.phoneHref} className="link whitespace-nowrap">
                    {person.phone}
                  </a>{" "}
                  · {person.location}
                </span>
              </p>
            </div>
          </div>
        </div>

        <footer className="foot">
          <p>
            {person.name}, {person.role}
          </p>
          {/* Not a paragraph: the résumé viewer brings a dialog, and browsers end a paragraph there. */}
          <div>
            {hasResume && <ResumeActions />}
            <a className="link" href={person.github}>
              GitHub
            </a>
            <a className="link" href={person.linkedin}>
              LinkedIn
            </a>
            <a className="link" href="#top">
              Back to the top
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
}

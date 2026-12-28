"use client";

import { useRef, useState } from "react";
import { person, sections } from "@/lib/content";
import { mailto, message, topics, type Topic } from "@/lib/message";
import { channels, Icon } from "./channels";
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
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
            <img src="/about/card.avif" alt="" width={800} height={1000} loading="lazy" />
            <p>Full stack developer who builds the screen and the system behind it</p>
            <ul>
              {channels.map(({ name, href, icon }) => (
                <li key={name}>
                  <a href={href} aria-label={name} className="disc">
                    <Icon path={icon} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <nav aria-label="Footer">
              <a className="link" href="#top">
                Home
              </a>
              {sections.filter(({ id }) => ["about", "skills", "work"].includes(id)).map(({ id, title }) => (
                <a key={id} className="link" href={`#${id}`}>
                  {title}
                </a>
              ))}
              {hasResume && <ResumeActions />}
            </nav>
            <p>
              © {person.name}, {person.location}
            </p>
          </div>
        </footer>
      </div>
    </section>
  );
}

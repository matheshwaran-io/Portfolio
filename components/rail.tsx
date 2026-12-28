"use client";

import { useCentered } from "@/lib/use-centered";

/** Stays beside the page and marks the part being read. */
export function Rail({ parts }: { parts: { id: string; title: string }[] }) {
  const here = useCentered(".part");
  return (
    <nav aria-label="On this page" className="rail">
      <p>On this page</p>
      <ul>
        {parts.map(({ id, title }, i) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={i === here ? "location" : undefined}>
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

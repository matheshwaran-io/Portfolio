"use client";

import { useRef, useState } from "react";
import { resources, slug } from "@/lib/resources";

const total = resources.reduce((n, { items }) => n + items.length, 0);

/** Opens on a few of each group. Picking a group or searching shows everything that fits, one or the other at a time. */
export function ResourceList() {
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");

  const words = query.toLowerCase().replaceAll("'", "’").split(/\s+/).filter(Boolean);
  const shown = resources
    .filter(({ group }) => !picked || group === picked)
    .map(({ group, items }) => ({ group, items: items.filter(({ name, text }) => words.every((word) => `${name} ${text} ${group}`.toLowerCase().includes(word))) }))
    .filter(({ items }) => items.length);
  const found = shown.reduce((n, { items }) => n + items.length, 0);

  const pick = (group: string) => {
    setPicked(group);
    setQuery("");
  };

  return (
    <>
      <div className="finder needs-script" role="search">
        <input
          type="search"
          aria-label="Search resources"
          placeholder={`Search ${total} resources`}
          value={query}
          onChange={(e) => {
            setPicked("");
            setQuery(e.target.value);
          }}
        />
        <div role="group" aria-label="Show">
          {["", ...resources.map(({ group }) => group)].map((group) => (
            <button key={group} type="button" className="head-link cursor-pointer" aria-pressed={!words.length && picked === group} onClick={() => pick(group)}>
              {group || "All"}
            </button>
          ))}
        </div>
        <p role="status">{words.length > 0 && (found ? `${found} found` : `Nothing found for “${query.trim()}”`)}</p>
      </div>

      <div ref={list} tabIndex={-1} className="shelves" data-brief={(!picked && !words.length) || undefined}>
        {shown.map(({ group, items }) => (
          <section key={group} aria-label={group}>
            <div>
              <h2 className="display">{group}</h2>
              {!picked && !words.length && items.length > 3 && (
                <button
                  type="button"
                  className="link needs-script min-h-11 cursor-pointer"
                  aria-label={`See all ${items.length} in ${group}`}
                  onClick={() => {
                    pick(group);
                    // This button is about to go, so the keyboard carries on from the top of the list.
                    list.current!.focus();
                    list.current!.scrollIntoView();
                  }}
                >
                  See all {items.length}
                </button>
              )}
            </div>
            <ul>
              {items.map(({ name, href, text }) => (
                <li key={name}>
                  <a href={href}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
                    <img src={`/resources/${slug(name)}.avif`} alt="" width={800} height={500} loading="lazy" />
                    <span>
                      <b>{name}</b> {text}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

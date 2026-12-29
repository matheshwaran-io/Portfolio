"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/content";
import { type Area, type Beat, demos } from "@/lib/demos";
import { clamp } from "@/lib/glasses";

/** Where to put a page of 1440 by 900 so that this part of it fills the stage. Its edges never come into the picture, by a pixel. */
function camera([x, y, w, h]: Area, stage: { w: number; h: number }) {
  const zoom = Math.max((stage.w + 2) / 1440, (stage.h + 2) / 900, Math.min(stage.w / w, stage.h / h, 1.15));
  return { zoom, x: clamp(stage.w / 2 - zoom * (x + w / 2), stage.w - 1440 * zoom, 0), y: clamp(stage.h / 2 - zoom * (y + h / 2), stage.h - 900 * zoom, 0) };
}

const picture = (id: string, name: string) => `/demo/${id}-${name}.avif`;

/** Loads and unpacks what comes next. A picture that fails must not stop the story. */
const ready = (id: string, { page, phones = [] }: Beat) =>
  Promise.all(
    [page, ...phones].map((name) => {
      const img = new Image();
      img.src = picture(id, name);
      return img.decode().catch(() => {});
    }),
  );

const time = (beats: Beat[]) => beats.reduce((sum, { ms }) => sum + ms, 0);

/** A browser window with a tab for each project. In each, the app is used: pointers move and press, pages answer, phones come in. */
export function ProjectWindow({ projects }: { projects: Pick<Project, "id" | "name" | "summary" | "live">[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const [{ at, beat }, play] = useState({ at: 0, beat: 0 });
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState(false);
  /** Until the visitor chooses, one project follows the other. */
  const [chosen, setChosen] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const { id, name } = projects[at];
  const { you, other, phones = [], free, beats } = demos[id];
  const now = beats[beat];
  const before = beats[beat - 1];
  const view = size && camera(size.w < 900 ? now.near : now.look, size);

  useEffect(() => {
    const el = stage.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const watch = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        setSeen(isIntersecting);
        if (calm.matches) setPlaying(false);
      },
      { threshold: 0.4 },
    );
    const measure = new ResizeObserver(([{ contentRect }]) => setSize({ w: contentRect.width, h: contentRect.height }));
    watch.observe(el);
    measure.observe(el);
    return () => {
      watch.disconnect();
      measure.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing || !seen) return;
    let gone = false;
    const next = beat + 1 < beats.length ? { at, beat: beat + 1 } : { at: chosen ? at : (at + 1) % projects.length, beat: 0 };
    const then = projects[next.at].id;
    // On a slow line the story waits for its pictures.
    Promise.all([new Promise((done) => setTimeout(done, beats[beat].ms)), ready(then, demos[then].beats[next.beat])]).then(() => {
      if (!gone) play(next);
    });
    return () => {
      gone = true;
    };
  }, [playing, seen, chosen, at, beat, beats, projects]);

  const choose = (to: number) => {
    setChosen(true);
    play({ at: to, beat: 0 });
  };
  // While it plays, a step starts at its beginning. Standing still, it shows how it ends.
  const jump = (to: number) => {
    setChosen(true);
    play({ at, beat: playing ? beats.findIndex(({ step }) => step === to) : beats.findLastIndex(({ step }) => step === to) });
  };
  const byKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: projects.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = (to + projects.length) % projects.length;
    choose(next);
    (event.currentTarget.children[next] as HTMLElement).focus();
  };

  const pointer = (who: "you" | "other", label: string) => {
    const point = now[who];
    if (!size || !view || !point) return null;
    const x = view.x + view.zoom * point[0];
    const y = view.y + view.zoom * point[1];
    const out = x < 0 || y < 0 || x > size.w || y > size.h;
    return (
      <span key={`${id} ${who}`} className="pointer" data-who={who} data-moved={before?.[who] !== point || undefined} data-out={out || undefined} style={{ "--x": `${x}px`, "--y": `${y}px` } as React.CSSProperties}>
        <span>
          {now.press === who && <i key={beat} />}
          <svg viewBox="0 0 24 24">
            <path d="M4 3.2 20.4 10.6l-7.2 2.3-3.2 7Z" />
          </svg>
          <b>{label}</b>
        </span>
      </span>
    );
  };

  return (
    // Nothing may change under someone who is using it.
    <div className="demo" onFocus={() => setChosen(true)}>
      <div role="tablist" aria-label="Projects" className="demo-tabs needs-script" onKeyDown={byKey}>
        {projects.map((project, i) => (
          <button key={project.id} type="button" role="tab" id={`tab-${project.id}`} aria-selected={i === at} aria-controls="demo" tabIndex={i === at ? 0 : -1} onClick={() => choose(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
            <img src={demos[project.id].icon} alt="" width={40} height={40} loading="lazy" />
            <span>{project.name}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" id="demo" aria-labelledby={`tab-${id}`}>
        <div className="demo-screen">
          <div className="demo-bar">
            <p>
              {name} <span>{now.path}</span>
            </p>
            <small>Sample data</small>
            <button type="button" className="needs-script" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={playing ? "M8 5v14M16 5v14" : "M8 5.5v13l10.5-6.5Z"} />
              </svg>
            </button>
          </div>

          <div ref={stage} className="demo-stage" data-phones={now.phones?.length} data-free={free} aria-hidden>
            <div key={id} className="demo-page" style={view ? { width: 1440, height: 900, transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` } : undefined}>
              {[...new Set(beats.map(({ page }) => page))].map((page) => (
                // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
                <img key={page} src={picture(id, page)} alt="" width={2880} height={1800} loading="lazy" decoding="async" data-now={page === now.page || undefined} />
              ))}
            </div>
            {pointer("other", other)}
            {pointer("you", you)}
            {phones.map((label, i) => (
              <div key={label} className="handset" data-on={now.phones?.[i] ? "" : undefined}>
                <b>{label}</b>
                <div>
                  {[...new Set(beats.map((one) => one.phones?.[i]))].map(
                    (screen) =>
                      screen && (
                        // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
                        <img key={screen} src={picture(id, screen)} alt="" width={780} height={1400} decoding="async" data-now={screen === now.phones?.[i] || undefined} />
                      ),
                  )}
                </div>
              </div>
            ))}
            <a href={`/projects#${id}`} tabIndex={-1} className="demo-open">
              <span>Open {name} →</span>
            </a>
          </div>
        </div>

        <div className="demo-texts" onPointerEnter={() => setChosen(true)}>
          {projects.map(({ id, name, summary, live }, i) => (
            <div key={id} className="demo-text" data-on={i === at || undefined}>
              <div>
                <h3 className="display">{name}</h3>
                <p>{summary}</p>
                <p>
                  <a href={`/projects#${id}`} className="link more-link">
                    Read the case <span aria-hidden>→</span>
                  </a>
                  {live && (
                    <a href={live} className="link more-link">
                      Open the live app
                    </a>
                  )}
                </p>
              </div>
              <ol className="stops" aria-label={`What happens in ${name}`}>
                {demos[id].steps.map(({ title, text }, k) => {
                  const on = i === at && now.step === k;
                  const told = time(beats.slice(0, beat + 1).filter(({ step }) => step === k)) / time(beats.filter(({ step }) => step === k));
                  return (
                    <li key={title} data-on={on || undefined} style={{ "--told": i === at && seen ? told : 0, "--ms": `${on && playing ? now.ms : 300}ms` } as React.CSSProperties}>
                      <button type="button" aria-pressed={on} onClick={() => jump(k)}>
                        {title}
                      </button>
                      <div>
                        <p>{text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Step, System as Plan } from "@/lib/architecture";
import { canRender3d } from "@/lib/particles";
import { Guard } from "./guard";

const SystemScene = dynamic(() => import("./system-scene"), { ssr: false });

type SystemProps = {
  name: string;
  layers: Plan["layers"];
  journeys: { name: string; steps: (Step & { href: string })[] }[];
};

/** The parts of a system on their layers, and one request on its way through them. Flat, until the model stands in its place. */
export function System({ name, layers, journeys }: SystemProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [journey, setJourney] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState<string | null>(null);
  const [model, setModel] = useState(false);
  const [ready, setReady] = useState(false);
  const { steps } = journeys[journey];
  const route = useMemo(() => steps.map(({ at }) => at), [steps]);

  useEffect(() => {
    const el = stage.current!;
    // On a phone the words on the model would be too small to read, and a picture cannot take on the colours of high contrast.
    const wide = matchMedia("(min-width: 48rem) and (forced-colors: none)");
    let close = false;
    const look = () => {
      const show = close && wide.matches && canRender3d();
      setModel(show);
      if (!show) setReady(false);
    };
    const coming = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      coming.disconnect();
      close = true;
      look();
    }, { rootMargin: "500px" });
    coming.observe(el);
    wide.addEventListener("change", look);
    return () => {
      coming.disconnect();
      wide.removeEventListener("change", look);
    };
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => {
    setModel(false);
    setReady(false);
  }, []);

  useEffect(() => {
    if (!playing) return;
    // The light needs a second to arrive. After that there is time to read.
    const next = setTimeout(
      () => {
        if (step < steps.length - 1) setStep(step + 1);
        else setPlaying(false);
      },
      1400 + steps[step].text.length * 42,
    );
    return () => clearTimeout(next);
  }, [playing, step, steps]);

  const go = (to: number, on = journey) => {
    setPlaying(false);
    setJourney(on);
    setStep(to);
  };
  const visit = (part: string) => {
    const here = route.indexOf(part, step + 1);
    if (here >= 0 || route.includes(part)) return go(here >= 0 ? here : route.indexOf(part));
    const other = journeys.findIndex((one) => one.steps.some(({ at }) => at === part));
    go(journeys[other].steps.findIndex(({ at }) => at === part), other);
  };
  const place = (part: string) => {
    const row = layers.findIndex(({ parts }) => parts.includes(part));
    const { parts } = layers[row];
    return { x: ((parts.indexOf(part) + 0.5) / parts.length) * 100, y: ((row + 0.5) / layers.length) * 100 };
  };

  return (
    <div className="system">
      <div ref={stage} className="system-stage" data-ready={ready || undefined}>
        {model && (
          <Guard onFail={onFail}>
            <SystemScene layers={layers} route={route} step={step} near={near} stage={stage} onReady={onReady} onFail={onFail} />
          </Guard>
        )}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {route.slice(1).map((part, i) => {
            const a = place(route[i]);
            const b = place(part);
            // Side by side, the line dips under the parts to be seen between them.
            const bend = a.y === b.y ? a.y + 11 : (a.y + b.y) / 2;
            const d = `M${a.x} ${a.y}C${a.x} ${bend} ${b.x} ${bend} ${b.x} ${b.y}`;
            return (
              <g key={`${journey} ${part} ${i}`}>
                <path d={d} />
                <path d={d} pathLength={1} data-on={i < step || undefined} />
              </g>
            );
          })}
        </svg>
        {layers.map((layer) => (
          <div key={layer.name} className="system-layer">
            <p>{layer.name}</p>
            {layer.parts.map((part) => (
              <button
                key={part}
                type="button"
                data-part={part}
                data-route={route.includes(part) || undefined}
                aria-current={route[step] === part ? "step" : undefined}
                onClick={() => visit(part)}
                onPointerEnter={() => setNear(part)}
                onPointerLeave={() => setNear(null)}
                onFocus={() => setNear(part)}
                onBlur={() => setNear(null)}
              >
                {part}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="journeys">
        <div className="journey-names" role="group" aria-label={`What happens in ${name}`}>
          {journeys.map((one, i) => (
            <button key={one.name} type="button" aria-pressed={i === journey} onClick={() => go(0, i)}>
              {one.name}
            </button>
          ))}
        </div>
        {journeys.map((one, i) => (
          <ol key={one.name} data-on={i === journey || undefined} aria-label={one.name}>
            {one.steps.map(({ at, title, text, file, href }, k) => {
              const on = i === journey && k === step;
              return (
                <li key={title} data-on={on || undefined} data-past={(i === journey && k < step) || undefined}>
                  <button type="button" aria-expanded={on} onClick={() => go(k, i)}>
                    <span>{at}</span>
                    {title}
                  </button>
                  <div>
                    <div>
                      <p>{text}</p>
                      <a href={href} className="file" aria-label={`Read ${file} on GitHub`}>
                        {file.split("/").at(-1)}
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        ))}
        <button
          type="button"
          className="button needs-script border border-edge hover:border-snow"
          onClick={() => {
            if (!playing && step === steps.length - 1) setStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause" : step === steps.length - 1 ? "Play again" : "Play the journey"}
        </button>
        <p className="sr-only" aria-live="polite">
          {playing && `${steps[step].at}: ${steps[step].title}. ${steps[step].text}`}
        </p>
      </div>
    </div>
  );
}

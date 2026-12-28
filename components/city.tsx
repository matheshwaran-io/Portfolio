"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Year } from "@/lib/contributions";
import { canRender3d } from "@/lib/particles";
import { Guard } from "./guard";

const CityScene = dynamic(() => import("./city-scene"), { ssr: false });

const told = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const tell = ({ from, counts }: Year, i: number) => `${counts[i] || "No"} contribution${counts[i] === 1 ? "" : "s"} on ${told.format(Date.parse(from) + i * 864e5)}`;

/** The year as GitHub's flat calendar, until the same year stands there as a city. */
export function City({ from, counts, label }: Year & { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [here, setHere] = useState(false);
  const [ready, setReady] = useState(false);
  const [day, setDay] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current!;
    const coming = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      coming.disconnect();
      setNear(canRender3d());
    }, { rootMargin: "700px" });
    const seen = new IntersectionObserver(([{ isIntersecting }]) => isIntersecting && setHere(true), { threshold: 0.4 });
    coming.observe(el);
    seen.observe(el);
    return () => {
      coming.disconnect();
      seen.disconnect();
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => {
    setNear(false);
    setReady(false);
  }, []);
  const first = new Date(from).getUTCDay();
  const weeks = Math.ceil((first + counts.length) / 7);

  return (
    <figure className="city" data-ready={ready || undefined}>
      <div ref={box} role="img" aria-label={label}>
        <svg viewBox={`0 0 ${weeks} 7`} aria-hidden>
          {counts.map((count, i) => (
            <rect key={i} x={Math.floor((first + i) / 7) + 0.1} y={((first + i) % 7) + 0.1} width={0.8} height={0.8} rx={0.12} fillOpacity={count ? Math.min(1, 0.35 + count / 24) : 0.09} />
          ))}
        </svg>
        {near && (
          <Guard onFail={onFail}>
            <CityScene from={from} counts={counts} grow={here} onDay={setDay} onReady={onReady} onFail={onFail} />
          </Guard>
        )}
      </div>
      <figcaption aria-live="polite">{!ready ? label : day === null ? "One lit window for each contribution. Drag to turn it, pick a day to read it." : tell({ from, counts }, day)}</figcaption>
    </figure>
  );
}

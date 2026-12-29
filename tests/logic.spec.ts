import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { systems } from "../lib/architecture";
import { projects } from "../lib/content";
import saved from "../lib/contributions.json";
import { parseYear, sumUp } from "../lib/contributions";
import { demos } from "../lib/demos";
import { shot, WORN } from "../lib/glasses";
import { mailto, message, topics } from "../lib/message";

const screens = [
  { w: 1440, h: 900, photo: { x: 430, y: 0, w: 1008, h: 1008 } },
  { w: 390, h: 844, photo: { x: -100, y: 0, w: 577, h: 577 } },
];

test("the drawn glasses start and lean in exactly on the photographed ones", () => {
  for (const { w, h, photo } of screens) {
    // Until the photo has faded, both pairs have to move and grow as one, or there would be two of them.
    for (const p of [0, 0.05, 0.1, 0.17, 0.22]) {
      const { glasses, at, zoom } = shot(p, w, h, photo, w < h);
      expect(glasses.x).toBeCloseTo(at.x, 5);
      expect(glasses.y).toBeCloseTo(at.y, 5);
      expect(glasses.lens / (WORN.lens * photo.w)).toBeCloseTo(zoom, 5);
      expect(glasses.yaw).toBe(0);
    }
    expect(shot(0, w, h, photo, w < h)).toMatchObject({ zoom: 1, photoBlur: 0, photoLight: 1, worldLight: 0 });
    const end = shot(1, w, h, photo, w < h);
    expect(end).toMatchObject({ photoLight: 0, worldLight: 1, worldBlur: 0 });
    expect(end.glasses.solid).toBe(0);
    for (let p = 0; p <= 1; p += 0.01) expect(Object.values(shot(p, w, h, photo, w < h).glasses).every(Number.isFinite)).toBe(true);
  }
});

test("the letter reads well with any field left empty", () => {
  expect(message("Priya", "Acme", "a job")).toEqual({ subject: "Job at Acme", body: "Hi Matheshwaran,\n\nI'm Priya from Acme. I'd like to talk to you about a job.\n\n" });
  expect(message(" Priya ", "", "an internship")).toEqual({ subject: "Internship", body: "Hi Matheshwaran,\n\nI'm Priya. I'd like to talk to you about an internship.\n\n" });
  expect(message("", "Acme", "a project").body).toContain("I'm writing from Acme. I'd like to talk to you about a project.");
  expect(message("", "  ", "something else")).toEqual({ subject: "Hello", body: "Hi Matheshwaran,\n\nI'd like to get in touch.\n\n" });
  for (const topic of topics) {
    const url = new URL(mailto("me@example.com", message("A&B", "50% + more", topic)));
    expect(url.searchParams.get("body")).toContain("I'm A&B from 50%");
    expect(url.href).not.toContain("+");
  }
});

test("every step of a journey is at a part that is drawn, and none stands still", () => {
  for (const { id, layers, journeys } of systems) {
    expect(projects.map((project) => project.id)).toContain(id);
    const parts = layers.flatMap((layer) => layer.parts);
    expect(new Set(parts).size, id).toBe(parts.length);
    // A part nobody passes would do nothing when it is pressed.
    expect(new Set(journeys.flatMap(({ steps }) => steps.map(({ at }) => at))), id).toEqual(new Set(parts));
    for (const { name, steps } of journeys) expect(steps.slice(1).every(({ at }, i) => at !== steps[i].at), `${id}: ${name}`).toBe(true);
  }
});

test("every moment in the project window has its pictures, and looks at a part of the page", () => {
  const used = new Set<string>();
  for (const [id, { steps, phones = [], beats }] of Object.entries(demos)) {
    for (const { page, look, near, you, other, press, phones: screens = [], ...beat } of beats) {
      for (const name of [page, ...screens]) used.add(`${id}-${name}.avif`);
      for (const [x, y, w, h] of [look, near]) expect(x >= 0 && y >= 0 && x + w <= 1440 && y + h <= 900, `${id} ${page}`).toBe(true);
      // Who presses is there, and in the picture on every screen.
      const spot = { you, other }[press ?? "you"];
      if (press) for (const [x, y, w, h] of [look, near]) expect(spot && spot[0] > x && spot[0] < x + w && spot[1] > y && spot[1] < y + h, `${id} ${page}`).toBe(true);
      // Every phone has a name.
      expect(screens.length).toBeLessThanOrEqual(phones.length);
      expect(beat.ms).toBeGreaterThan(1200);
    }
    expect(beats.map(({ step }) => step).filter((step, i, all) => step !== all[i - 1]), id).toEqual(steps.map((_, i) => i));
  }
  expect(readdirSync("public/demo").filter((name) => name.endsWith(".avif")).sort()).toEqual([...used].sort());
});

test("a year is read from GitHub's calendar, whatever order its days are in", () => {
  const date = (i: number) => new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10);
  const day = (i: number, said: string) =>
    `<td data-ix="1" data-date="${date(i)}" id="contribution-day-${i}" data-level="0"></td>\n<tool-tip id="tip-${i}" for="contribution-day-${i}" class="sr-only">${said} on January 1st.</tool-tip>`;
  const said = Array.from({ length: 365 }, (_, i) => (i === 3 ? "1 contribution" : i === 4 ? "1,204 contributions" : "No contributions"));
  // GitHub lists all Sundays first, then all Mondays, and so on.
  const html = Array.from({ length: 365 }, (_, i) => i).sort((a, b) => (a % 7) - (b % 7) || a - b).map((i) => day(i, said[i])).join("");
  const { from, counts } = parseYear(html);
  expect(from).toBe("2026-01-04");
  expect(counts.slice(2, 6)).toEqual([0, 1, 1204, 0]);
  expect(sumUp(counts)).toEqual({ total: 1205, active: 2, streak: 2, most: 1204 });
  expect(() => parseYear("<html>Something else</html>")).toThrow();
  expect(new Date(saved.from).getUTCDay()).toBe(0);
  expect(saved.counts.length).toBeGreaterThanOrEqual(365);
});

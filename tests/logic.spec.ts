import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { projects } from "../lib/content";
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
      const { glasses, at, zoom } = shot(p, w, h, photo);
      expect(glasses.x).toBeCloseTo(at.x, 5);
      expect(glasses.y).toBeCloseTo(at.y, 5);
      expect(glasses.lens / (WORN.lens * photo.w)).toBeCloseTo(zoom, 5);
      expect(glasses.yaw).toBe(0);
    }
    expect(shot(0, w, h, photo)).toMatchObject({ zoom: 1, photoBlur: 0, photoLight: 1, worldLight: 0 });
    const end = shot(1, w, h, photo);
    expect(end).toMatchObject({ photoLight: 0, worldLight: 1, worldBlur: 0 });
    expect(end.glasses.solid).toBe(0);
    for (let p = 0; p <= 1; p += 0.01) expect(Object.values(shot(p, w, h, photo).glasses).every(Number.isFinite)).toBe(true);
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

test("every project has three pieces of code, each with marked lines", () => {
  for (const { id, spots } of projects) {
    const columns = readFileSync(`content/code/${id}.txt`, "utf8").split(/^=== /m).slice(1);
    expect(columns, id).toHaveLength(spots.length);
    columns.forEach((column, i) => {
      expect(column.match(/^>>$/gm)?.length ?? 1, `${id} ${i}: an opening and a closing mark`).toBeGreaterThan(1);
      expect(column.match(/^>>$/gm)!.length % 2, `${id} ${i}: marks come in pairs`).toBe(0);
      expect(Number(column.split("\n")[0]), `${id} ${i}: marked lines and lens at the same height`).toBeCloseTo(spots[i].y, 5);
    });
  }
});

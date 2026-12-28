import { cacheLife } from "next/cache";
import saved from "./contributions.json";
import { person } from "./content";

/** A year of days in a row: the first date, and how many contributions each day has. */
export type Year = { from: string; counts: number[] };

/** Reads the calendar as GitHub puts it on a profile. */
export function parseYear(html: string): Year {
  const told = new Map([...html.matchAll(/<tool-tip[^>]*\sfor="([\w-]+)"[^>]*>\s*(No|[\d,]+) contribution/g)].map(([, id, n]) => [id, n === "No" ? 0 : Number(n.replace(",", ""))]));
  const days = [...html.matchAll(/data-date="([\d-]+)" id="([\w-]+)"/g)].map(([, date, id]) => ({ date, count: told.get(id) })).sort((a, b) => a.date.localeCompare(b.date));
  const counts = days.map(({ count }) => count).filter((count) => count !== undefined);
  if (days.length < 365 || counts.length < days.length) throw new Error("GitHub's calendar is not the one this code knows");
  return { from: days[0].date, counts };
}

/** Asks GitHub once a day. If that fails, the page shows the year saved in contributions.json. */
export async function getYear(): Promise<Year> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 86400, expire: 31536000 });
  try {
    const answer = await fetch(`https://github.com/users/${new URL(person.github).pathname.slice(1)}/contributions`, { signal: AbortSignal.timeout(8000) });
    if (!answer.ok) throw new Error(`GitHub answered ${answer.status}`);
    return parseYear(await answer.text());
  } catch (error) {
    console.error(error);
    return saved;
  }
}

export function sumUp(counts: number[]) {
  let streak = 0;
  let run = 0;
  for (const count of counts) streak = Math.max(streak, (run = count ? run + 1 : 0));
  return { total: counts.reduce((a, b) => a + b, 0), active: counts.filter(Boolean).length, streak, most: Math.max(...counts) };
}

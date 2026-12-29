import type { ProjectId } from "./content";

/** Everything on a page is measured on a window of 1440 by 900: x, y, width, height. */
export type Area = readonly [number, number, number, number];
export type Point = readonly [number, number];

/** One moment of a story: what is on the screen, where the camera looks, and what the pointers do. */
export type Beat = {
  step: number;
  /** The page on show, `public/demo/<project>-<page>.avif`, and where it is in the app. */
  page: string;
  path: string;
  /** The part of the page to look at: on a wide screen, and on a phone. */
  look: Area;
  near: Area;
  you?: Point;
  other?: Point;
  /** Who presses, once the pointer has arrived. */
  press?: "you" | "other";
  /** The phones in front of the page, `public/demo/<project>-<screen>.avif`. */
  phones?: string[];
  /** How long it stays, in milliseconds. */
  ms: number;
};

export type Demo = {
  icon: string;
  /** The names at the two pointers. */
  you: string;
  other: string;
  /** The names on the phones, and the side of the page they leave free. */
  phones?: string[];
  free?: "left" | "right";
  steps: { title: string; text: string }[];
  beats: Beat[];
};

/** A moment only says what changes. The rest stays as it was, except the press. */
const story = (first: Beat, ...changes: Partial<Beat>[]) => changes.reduce<Beat[]>((beats, change) => [...beats, { ...beats.at(-1)!, press: undefined, ...change }], [first]);

// The full width of a page, as high as the flattest window shows it.
const top: Area = [0, 0, 1440, 455];
const bottom: Area = [0, 445, 1440, 455];

/** What the project window on Home plays. The pictures are the real interfaces with made-up people, and every answer on them is the app's own. */
export const demos: Record<ProjectId, Demo> = {
  curiousbees: {
    icon: "/about/curiousbees.avif",
    you: "Scholar",
    other: "Supervisor",
    steps: [
      { title: "A scholar asks", text: "They choose a supervisor who still has a place, and send their topic." },
      { title: "The supervisor decides", text: "The request waits until that supervisor accepts it." },
      { title: "The portal opens", text: "Thesis, stage, milestones and supervisor, all in one place." },
    ],
    beats: story(
      { step: 0, page: "choose", path: "/onboarding", look: top, near: [390, 20, 450, 480], you: [1130, 420], ms: 1300 },
      { look: bottom, near: [425, 400, 450, 480], you: [745, 482], press: "you", ms: 1500 },
      { page: "chosen", near: [640, 420, 440, 480], you: [930, 822], press: "you", ms: 1500 },
      { page: "waiting", path: "/verification-pending", look: [0, 244, 1440, 455], near: [470, 190, 500, 420], ms: 2300 },
      { step: 1, page: "request", path: "/supervisor/requests/…", look: top, near: [450, 90, 460, 480], you: undefined, other: [1290, 330], ms: 1500 },
      { look: bottom, near: [930, 520, 420, 380], other: [1170, 858], press: "other", ms: 1600 },
      { page: "confirm", look: [0, 224, 1440, 455], near: [500, 300, 490, 300], other: [800, 517], press: "other", ms: 1500 },
      { page: "accepted", look: top, near: [445, 130, 460, 420], other: [720, 415], ms: 2100 },
      { step: 2, page: "portal", path: "/my-research", near: [280, 90, 460, 480], other: undefined, you: [1010, 330], ms: 2300 },
      { look: bottom, near: [1040, 560, 390, 340], you: [1265, 648], ms: 3000 },
    ),
  },
  electify: {
    icon: "/demo/electify.svg",
    you: "You",
    other: "Classmate",
    steps: [
      { title: "Two students, one seat left", text: "The seat counts change live while both are still choosing." },
      { title: "Both press confirm", text: "The server locks the subject and counts its seats again." },
      { title: "One gets it", text: "The other keeps their other subject, and picks one that is still open." },
    ],
    beats: story(
      { step: 0, page: "window", path: "/dashboard", look: [0, 99, 1440, 455], near: [150, 60, 460, 500], you: [640, 490], other: [1190, 470], ms: 1700 },
      { near: [530, 320, 420, 420], you: [872, 380], press: "you", ms: 1400 },
      { page: "picked", look: bottom, near: [155, 560, 420, 340], you: [500, 741], press: "you", ms: 1600 },
      { page: "ready", near: [530, 320, 420, 420], other: [790, 470], ms: 1800 },
      { step: 1, near: [860, 640, 420, 260], you: [1170, 848], press: "you", ms: 1500 },
      { page: "review", look: [0, 224, 1440, 455], near: [484, 205, 500, 500], you: [880, 585], other: [748, 656], press: "other", ms: 1500 },
      { you: [902, 634], press: "you", ms: 1500 },
      { step: 2, page: "taken", look: [0, 309, 1440, 455], near: [530, 335, 380, 420], you: [950, 640], other: undefined, ms: 2600 },
      { you: [650, 716], press: "you", ms: 1500 },
      { page: "again", look: [0, 99, 1440, 455], near: [160, 335, 380, 420], ms: 1800 },
      { page: "receipt", path: "/dashboard/success", look: [0, 129, 1440, 455], near: [500, 80, 440, 480], you: [1130, 420], ms: 2800 },
    ),
  },
  eventdeck: {
    icon: "/demo/eventdeck.svg",
    you: "Guest",
    other: "",
    phones: ["First scan", "Second scan"],
    free: "left",
    steps: [
      { title: "One ticket, one code", text: "Every ticket in a booking has a QR code of its own." },
      { title: "The first scan lets them in", text: "The phone at the door shows the name, the tier and the new count." },
      { title: "The second scan is refused", text: "It says when the ticket was first scanned, and by whom." },
    ],
    beats: story(
      { step: 0, page: "booking", path: "/my/bookings/…", look: [0, 129, 1440, 455], near: [225, 130, 420, 460], you: [930, 560], ms: 1500 },
      { look: [100, 190, 1100, 440], near: [225, 300, 330, 300], you: [392, 500], press: "you", ms: 1900 },
      { step: 1, phones: ["scan-1"], ms: 1900 },
      { phones: ["welcome"], ms: 2200 },
      { step: 2, phones: ["welcome", "scan-2"], ms: 2000 },
      { phones: ["welcome", "refused"], ms: 3600 },
    ),
  },
  gq: {
    icon: "/demo/gq.svg",
    you: "",
    other: "",
    phones: ["A friend at home"],
    free: "right",
    steps: [
      { title: "The code keeps changing", text: "A new one every ten seconds, while the count goes up by itself." },
      { title: "A photo leaves the room", text: "A friend at home points a phone at it." },
      { title: "It no longer works", text: "Only the two newest codes count, so the photo is refused." },
    ],
    beats: story(
      { step: 0, page: "first", path: "/tutor", look: [0, 309, 1440, 455], near: [760, 380, 420, 420], ms: 2000 },
      { page: "second", ms: 1700 },
      { page: "third", near: [240, 400, 460, 360], ms: 1900 },
      { step: 1, near: [760, 380, 420, 420], phones: ["photo"], ms: 2700 },
      { step: 2, phones: ["expired"], ms: 3800 },
    ),
  },
};

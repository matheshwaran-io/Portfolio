/**
 * Every fact on the site lives here. Only add what the owner has confirmed or the code proves:
 * no team sizes, metrics, launch status or personal contributions that were not supplied.
 */

export const person = {
  name: "Matheshwaran R",
  role: "Full Stack Developer",
  email: "r.matheshwaran.io@gmail.com",
  github: "https://github.com/matheshwaran-io",
  linkedin: "https://linkedin.com/in/matheshwaran-io",
};

export const sections = [
  { id: "about", title: "About", note: "Who I am and what I work on" },
  { id: "skills", title: "Skills", note: "Each one linked to code that uses it" },
  { id: "journey", title: "Experience and education", note: "2021 to 2027" },
  { id: "work", title: "Selected work", note: "Four projects and the code behind them" },
  { id: "build", title: "What I can build", note: "And the projects that show it" },
  { id: "proof", title: "Learning and proof", note: "Certificate, course and repositories" },
  { id: "away", title: "Away from keyboard", note: "Gaming, bike rides, cinema and tech" },
  { id: "contact", title: "Contact", note: "Write to me about a role" },
] as const;

export type SectionId = (typeof sections)[number]["id"];

/** The order here is the order everywhere: cases, skill columns, repositories. */
export type ProjectId = "curiousbees" | "electify" | "eventdeck" | "gq";

export type Spot = {
  /** Where the lens rests on the screen, as fractions of its width and height. */
  x: number;
  y: number;
  title: string;
  text: string;
  file: string;
  lines: string;
};

export type Project = {
  id: ProjectId;
  name: string;
  summary: string;
  role?: string;
  /** Skill names as they appear in `skillLayers`. */
  stack: string[];
  alt: string;
  /** Said next to the screen when it does not show real records. */
  sample?: string;
  spots: Spot[];
  notes: { label: string; text: string }[];
  repo: string;
  /** Links to code point at this commit, so line numbers stay right when the repository moves on. */
  commit: string;
  live?: string;
};

export const projects: Project[] = [
  {
    id: "curiousbees",
    name: "CuriousBees",
    summary: "A university research collaboration platform, with separate areas for scholars, supervisors and administrators.",
    role: "Team Lead and Full Stack intern, May–August 2026. Delivered version\u00a02.",
    stack: ["Next.js", "NestJS", "PostgreSQL", "Prisma", "Docker"],
    alt: "CuriousBees audit log: a table of administrative actions with the person, details, category, severity and time of each",
    sample: "The real interface, filled with sample data.",
    spots: [
      {
        x: 0.19,
        y: 0.42,
        title: "Only admins can open this page",
        text: "The route names the roles it accepts. A guard turns everyone else away before the log is read.",
        file: "apps/api/src/admin/audit.controller.ts",
        lines: "L8-L11",
      },
      {
        x: 0.51,
        y: 0.6,
        title: "A supervisor is assigned in full, or not at all",
        text: "The scholar limit is checked again, then the request and the scholar's account change in one transaction.",
        file: "apps/api/src/supervisor-requests/requests.service.ts",
        lines: "L268-L315",
      },
      {
        x: 0.82,
        y: 0.45,
        title: "Entries say what changed",
        text: "An entry can hold the person, their role and the target, with the state before and after.",
        file: "apps/api/src/admin/audit-helper.ts",
        lines: "L29-L58",
      },
    ],
    notes: [
      { label: "The problem", text: "Scholars, supervisors and administrators work on the same research records, and each should see and change only their own part." },
      { label: "How it is built", text: "One repository holds a Next.js web app and a NestJS API, with PostgreSQL through Prisma and sign-in through Supabase." },
      { label: "How it is checked", text: "GitHub Actions runs lint, type checks and the build on every pull request to main. The web app and the API each have a Dockerfile." },
    ],
    repo: "CuriousBees_V2",
    commit: "4be7a6f7d0d313f146a5a1631563c35d196eb71a",
  },
  {
    id: "electify",
    name: "Electify",
    summary: "Elective registration, designed to prevent overbooking.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Drizzle ORM"],
    alt: "Electify sign-in page: the headline “Elective registration, without the scramble” beside a grid of seats and a sign-in form",
    spots: [
      {
        x: 0.19,
        y: 0.62,
        title: "The last seat goes to one student",
        text: "Confirmed seats are counted again while the elective is locked. If none are left, the student is told to choose another.",
        file: "src/lib/seat-ops.ts",
        lines: "L40-L43",
      },
      {
        x: 0.51,
        y: 0.6,
        title: "Two students cannot block each other",
        text: "A registration locks all its electives in the same order as everyone else's, so submissions queue instead of deadlocking.",
        file: "src/app/actions/register.ts",
        lines: "L222-L230",
      },
      {
        x: 0.82,
        y: 0.5,
        title: "One sign-in at a time",
        text: "Signing in on a second device ends the first session. The server checks this again whenever it reads the session.",
        file: "src/lib/auth.ts",
        lines: "L130-L177",
      },
    ],
    notes: [
      { label: "The problem", text: "A popular elective has fewer seats than students who want it, and they all choose during the same registration window." },
      { label: "How it is built", text: "Next.js server actions over PostgreSQL with Drizzle. Seat counts update through Supabase Realtime, or refresh every 30 seconds where that is switched off." },
      { label: "How it is checked", text: "GitHub Actions runs lint, unit tests, type checks and a build. Playwright specs cover registration, sessions and accessibility." },
    ],
    repo: "Electify",
    commit: "bacd0ec16f21654d24b9a84290d40e91492dfd5e",
    live: "https://srmelectify.vercel.app/login",
  },
  {
    id: "eventdeck",
    name: "EventDeck",
    summary: "Campus events, from booking and payment to a QR ticket at the door.",
    stack: ["Next.js", "Supabase", "Drizzle ORM"],
    alt: "EventDeck booking page: two QR tickets for a concert, the payment, and a list of steps from seats reserved to tickets issued",
    sample: "Fictional event and names, from the project's own demo data.",
    spots: [
      {
        x: 0.19,
        y: 0.5,
        title: "The first scan wins",
        text: "If two phones scan one ticket at the same moment, the database lets one through and the other sees who scanned it, and when.",
        file: "src/lib/server/checkin.ts",
        lines: "L66-L73",
      },
      {
        x: 0.51,
        y: 0.68,
        title: "Paid means verified",
        text: "The server recomputes Razorpay's signature before it trusts a payment. Payments run in test mode, and live keys are refused.",
        file: "src/lib/razorpay.ts",
        lines: "L33-L40",
      },
      {
        x: 0.82,
        y: 0.48,
        title: "A tier cannot be oversold",
        text: "The count only goes up while the total still fits the tier's capacity. If it does not fit, the whole booking is undone.",
        file: "src/lib/server/bookings.ts",
        lines: "L29-L48",
      },
    ],
    notes: [
      { label: "The problem", text: "Tickets can sell out while someone is still paying, and one QR code can be shown at the door twice." },
      { label: "How it is built", text: "Seats are held for ten minutes while the payment goes through, and released if it does not. Row-level security is on for every table." },
      { label: "How it is checked", text: "Vitest covers the rules and the booking engine, and a Playwright spec books tickets from start to finish with a simulated payment." },
    ],
    repo: "EventDeck",
    commit: "7d794da7f368f4fc62af1612194ef8f5094ef409",
    live: "https://eventdeck.online",
  },
  {
    id: "gq",
    name: "GQ Attendance",
    summary: "Attendance with a QR code that keeps changing and a check on location.",
    stack: ["Next.js", "Supabase", "PostgreSQL"],
    alt: "GQ Attendance faculty screen: 41 of 58 students present, next to a large QR code that changes in seven seconds",
    sample: "The real interface, filled with sample data.",
    spots: [
      {
        x: 0.2,
        y: 0.66,
        title: "The count moves by itself",
        text: "The faculty screen listens to the database through Supabase Realtime, so each check-in appears without a refresh.",
        file: "src/components/TutorDashboard.tsx",
        lines: "L298-L344",
      },
      {
        x: 0.51,
        y: 0.4,
        title: "You have to be in the room",
        text: "The phone's position is compared with the room's, within 50 metres unless the class sets another distance. Online classes skip this.",
        file: "src/app/actions/attendance.ts",
        lines: "L203-L225",
      },
      {
        x: 0.81,
        y: 0.64,
        title: "A photo of the code soon stops working",
        text: "The code is rebuilt every ten seconds from a secret, and only the current and the previous one are accepted.",
        file: "src/lib/attendance.ts",
        lines: "L19-L35",
      },
    ],
    notes: [
      { label: "The problem", text: "With a fixed QR code, one photo is enough to sign in friends who never came." },
      { label: "How it is built", text: "Next.js with PostgreSQL through Drizzle, and Supabase Realtime for the live count." },
      { label: "How it is checked", text: "Each check-in tests the code, the place and the phone. Two students on one phone are both flagged for the faculty to review." },
    ],
    repo: "GQAttendence",
    commit: "9f54fca8eba560c745b48ddaa780a0304494205a",
  },
];

export const repoUrl = (project: Project) => `${person.github}/${project.repo}`;

/** A file in the project's repository, or the address itself where the proof is a running site. */
export const proofUrl = (project: Project, proof: string, lines = "") =>
  proof.startsWith("https:") ? proof : `${repoUrl(project)}/blob/${project.commit}/${encodeURI(proof)}${lines && `#${lines}`}`;

/** MERN is the acronym: MongoDB, Express.js, React, Node.js. */
export const course = {
  name: "MERN Full Stack course",
  place: "GeeksforGeeks, Bengaluru",
  year: "2025",
  stack: ["MongoDB", "Express.js", "React", "Node.js"],
};

/** For each project, one file that shows the skill in use. */
export type Skill = { name: string; seen: Partial<Record<ProjectId, string>> };

export const skillLayers: { name: string; skills: Skill[] }[] = [
  {
    name: "Interface",
    skills: [
      {
        name: "React",
        seen: {
          curiousbees: "apps/web/src/app/(portal)/admin/audit/page.tsx",
          electify: "src/app/dashboard/picker/elective-card.tsx",
          eventdeck: "src/components/events/ticket-selector.tsx",
          gq: "src/components/TutorDashboard.tsx",
        },
      },
      {
        name: "Next.js",
        seen: {
          curiousbees: "apps/web/next.config.ts",
          electify: "src/app/actions/register.ts",
          eventdeck: "src/app/my/bookings/[id]/page.tsx",
          gq: "src/app/actions/attendance.ts",
        },
      },
      {
        name: "TypeScript",
        seen: {
          curiousbees: "apps/api/src/admin/audit-helper.ts",
          electify: "src/lib/seat-ops.ts",
          eventdeck: "src/lib/domain/tokens.ts",
          gq: "src/lib/attendance.ts",
        },
      },
      {
        name: "Tailwind CSS",
        seen: {
          curiousbees: "apps/web/tailwind.config.js",
          electify: "src/app/globals.css",
          eventdeck: "src/app/globals.css",
          gq: "src/app/globals.css",
        },
      },
      { name: "Zustand", seen: { curiousbees: "apps/web/src/store/useStore.ts" } },
    ],
  },
  {
    name: "Server",
    skills: [
      {
        name: "Node.js",
        seen: {
          curiousbees: "apps/api/src/main.ts",
          electify: "src/app/actions/auth.ts",
          eventdeck: "src/lib/razorpay.ts",
          gq: "src/lib/attendance.ts",
        },
      },
      { name: "NestJS", seen: { curiousbees: "apps/api/src/app.module.ts" } },
      { name: "Express.js", seen: { curiousbees: "apps/api/src/main.ts" } },
      {
        name: "REST APIs",
        seen: {
          curiousbees: "apps/api/src/admin/audit.controller.ts",
          eventdeck: "src/app/api/checkin/route.ts",
          gq: "src/app/api/attendance/check-in/route.ts",
        },
      },
      { name: "Swagger", seen: { curiousbees: "apps/api/src/main.ts" } },
    ],
  },
  {
    name: "Data",
    skills: [
      {
        name: "PostgreSQL",
        seen: {
          curiousbees: "apps/api/prisma/schema.prisma",
          electify: "src/lib/seat-ops.ts",
          eventdeck: "src/lib/server/bookings.ts",
          gq: "src/db/schema.ts",
        },
      },
      { name: "MongoDB", seen: {} },
      {
        name: "Supabase",
        seen: {
          curiousbees: "apps/api/src/auth/supabase.service.ts",
          electify: "src/lib/supabase.ts",
          eventdeck: "src/lib/server/storage.ts",
          gq: "src/lib/supabase-client.ts",
        },
      },
      { name: "Firebase", seen: {} },
      { name: "Prisma", seen: { curiousbees: "apps/api/prisma/schema.prisma" } },
      {
        name: "Drizzle ORM",
        seen: { electify: "src/lib/db/schema.ts", eventdeck: "src/db/schema.ts", gq: "src/db/schema.ts" },
      },
    ],
  },
  {
    name: "Delivery",
    skills: [
      { name: "Docker", seen: { curiousbees: "Dockerfile.api" } },
      { name: "GitHub Actions", seen: { curiousbees: ".github/workflows/main.yml", electify: ".github/workflows/ci.yml" } },
      { name: "Vercel", seen: { electify: "https://srmelectify.vercel.app/login", eventdeck: "vercel.json" } },
      { name: "Vitest", seen: { eventdeck: "tests/integration/booking-engine.test.ts" } },
      { name: "Playwright", seen: { electify: "tests/e2e/student-workflow.spec.ts", eventdeck: "e2e/booking.spec.ts" } },
    ],
  },
];

export const journey: {
  span: string;
  /** In years, for the line on the time axis. */
  from: number;
  to: number;
  title: string;
  place: string;
  text?: string;
}[] = [
  {
    span: "25 May to 25 August 2026",
    from: 2026.4,
    to: 2026.65,
    title: "Team Lead and Full Stack intern",
    place: "CuriousBees, SRMIST",
    text: "Led the team on a university research collaboration platform and delivered version\u00a02.",
  },
  { span: "2025–2027", from: 2025, to: 2027, title: "Master of Computer Applications", place: "SRMIST" },
  { span: course.year, from: 2025, to: 2025, title: course.name, place: course.place, text: "MongoDB, Express.js, React and Node.js." },
  { span: "2021–2025", from: 2021, to: 2025, title: "Bachelor of Computer Applications", place: "Thiruvalluvar University" },
];

export const certificate = {
  title: "Internship certificate",
  from: "Department of Computer Applications, SRM Institute of Science and Technology",
  text: "Three-month in-house internship on the Curious Bees project, 25 May to 25 August 2026.",
  quote: "Throughout the internship, the student demonstrated commendable learning, strong technical performance, and a professional work ethic.",
};

export const offers: { title: string; text: string; seenIn: ProjectId[] }[] = [
  {
    title: "Product interfaces",
    text: "Dashboards, forms and flows in React and Next.js, for people who have something to get done.",
    seenIn: ["curiousbees", "electify", "eventdeck", "gq"],
  },
  {
    title: "Booking and registration",
    text: "Sign-up and booking where places can run out and two people can want the same one.",
    seenIn: ["electify", "eventdeck"],
  },
  {
    title: "Tickets and check-in",
    text: "QR tickets and attendance codes, with a check-in that counts each person once.",
    seenIn: ["eventdeck", "gq"],
  },
  {
    title: "APIs and data models",
    text: "Services in NestJS and Next.js over PostgreSQL, with roles, transactions and a record of what changed.",
    seenIn: ["curiousbees", "electify"],
  },
];

export const away: { key: string; word?: string; text?: string }[] = [
  { key: "A", word: "Action", text: "GTA 6, BGMI\n& an Odyssey biker" },
  { key: "F", word: "Film", text: "Cinephile" },
  { key: "K", word: "Kit", text: "Tech setup" },
];

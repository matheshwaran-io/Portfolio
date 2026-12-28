/**
 * Every fact on the site lives here. Only add what the owner has confirmed or the code proves:
 * no team sizes, metrics, launch status or personal contributions that were not supplied.
 */

/** Where visitors end up: matheshwaran.in sends them here. Search engines are told that this address is the one to list. */
export const site = "https://www.matheshwaran.in";

export const person = {
  name: "Matheshwaran R",
  role: "Full Stack Developer",
  email: "r.matheshwaran.io@gmail.com",
  phone: "+91 70104 70598",
  phoneHref: "tel:+917010470598",
  location: "Bengaluru",
  languages: ["Tamil", "English"],
  resumeFile: "Matheshwaran_R_Full_Stack_Developer_Resume.pdf",
  github: "https://github.com/matheshwaran-io",
  linkedin: "https://linkedin.com/in/matheshwaran-io",
  instagram: "https://www.instagram.com/matheshwaran.in/",
  threads: "https://www.threads.com/@matheshwaran.in",
};

/** The menu, in the bar and at the foot of every page. */
export const menu = [
  { title: "Home", href: "/#top" },
  { title: "About", href: "/about" },
  { title: "Projects", href: "/projects" },
  { title: "Resources", href: "/resources" },
];

/** The parts of the home page, in order. */
export const sections = [
  { id: "about", title: "About" },
  { id: "skills", title: "Skills" },
  { id: "journey", title: "Experience and education" },
  { id: "projects", title: "Projects" },
  { id: "build", title: "What I can build" },
  { id: "proof", title: "Learning and proof" },
  { id: "away", title: "Away from keyboard" },
  { id: "contact", title: "Contact" },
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
    summary: "An academic collaboration platform for scholar-supervisor applications, Ph.D. research tracking, publications and university governance.",
    role: "Team Lead and Full Stack Developer Intern, May–August 2026 (14-member team). Delivered version\u00a02.",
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
      { label: "How it is built", text: "A Next.js and Zustand web app with a NestJS and Express.js API over PostgreSQL through Prisma, Supabase Auth, Swagger docs and audit logging." },
      { label: "How it is checked", text: "Tested AWS S3 storage and contributed to the v2 handoff for university deployment. GitHub Actions runs lint, type checks and the build on every pull request; web and API each have a Dockerfile." },
    ],
    repo: "CuriousBees_V2",
    commit: "4be7a6f7d0d313f146a5a1631563c35d196eb71a",
  },
  {
    id: "electify",
    name: "Electify",
    summary: "Elective registration, designed to prevent overbooking.",
    role: "September 2026",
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
      { label: "How it is built", text: "Next.js server actions over PostgreSQL with Drizzle, role-specific dashboards (students, tutors, coordinators and admins), JWT single-session sign-in, live seat counts and PDF registration receipts." },
      { label: "How it is checked", text: "140+ automated tests including concurrent attempts for the last seat and Playwright end-to-end flows. GitHub Actions runs lint, unit tests, type checks and production builds." },
    ],
    repo: "Electify",
    commit: "bacd0ec16f21654d24b9a84290d40e91492dfd5e",
    live: "https://srmelectify.vercel.app/login",
  },
  {
    id: "eventdeck",
    name: "EventDeck",
    summary: "Campus events, from booking and payment to a QR ticket at the door.",
    role: "October 2026",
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
      { label: "How it is built", text: "Separate flows for participants, organizers and admins with event publishing, 10-minute holds, a four-ticket limit, Razorpay test-mode payments with webhook signature verification, cancellations, refunds and reports." },
      { label: "How it is checked", text: "Row-level security enabled across 17 Supabase tables, 65 Vitest unit tests covering core domain and security rules, and a Playwright spec covering booking with simulated payment." },
    ],
    repo: "EventDeck",
    commit: "7d794da7f368f4fc62af1612194ef8f5094ef409",
    live: "https://eventdeck.online",
  },
  {
    id: "gq",
    name: "GQ Attendance",
    summary: "Attendance with a QR code that keeps changing and a check on location.",
    role: "November 2026",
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
      { label: "How it is built", text: "A Next.js PWA with PostgreSQL through Drizzle, rotating 10-second HMAC-SHA256 QR tokens, Supabase Realtime for live counts, Web Push timetable alerts, bulk CSV roster import, exports and print-ready registers." },
      { label: "How it is checked", text: "Each check-in enforces replay protection, a 50 m default GPS geofence and device fingerprint checks. Two students on one phone are flagged for faculty review." },
    ],
    repo: "GQAttendence",
    commit: "9f54fca8eba560c745b48ddaa780a0304494205a",
  },
];

/** What the Projects page needs to know. A project that is not a web app, such as a design, has no repository and no lens on the home page. */
export type Shown = Pick<Project, "name" | "summary" | "role" | "stack" | "alt" | "sample" | "notes" | "live"> & { id: string; repo?: string };

/** The Projects page, in this order. A category appears as soon as it has a project. */
export const categories: { name: string; projects: Shown[] }[] = [
  { name: "Full Stack", projects },
  { name: "UI/UX", projects: [] },
  { name: "AI/ML", projects: [] },
];

export const repoUrl = (project: { repo: string }) => `${person.github}/${project.repo}`;

/** A file in the project's repository, or the address itself where the proof is a running site. */
export const proofUrl = (project: Project, proof: string, lines = "") =>
  proof.startsWith("https:") ? proof : `${repoUrl(project)}/blob/${project.commit}/${encodeURI(proof)}${lines && `#${lines}`}`;

/** MERN is the acronym: MongoDB, Express.js, React, Node.js. */
export const course = {
  name: "MERN Full Stack Course",
  place: "GeeksforGeeks, Bengaluru",
  year: "Feb 2025",
  text: "Completed training in Express.js, responsive interfaces and REST API design.",
  stack: ["MongoDB", "Express.js", "React", "Node.js"],
};

export const cloudInternship = {
  name: "Cloud Virtual Internship (AWS Academy curriculum)",
  place: "AICTE–EduSkills · SRMIST, Kattankulathur",
  year: "Oct 2025 – Dec 2025",
  text: "Completed a 10-week virtual internship.",
};

/** Additional skills from the résumé outside the code-proof matrix above. */
export const additionalSkills: { label: string; items: string[] }[] = [
  { label: "Programming & Web", items: ["Python", "JavaScript", "SQL", "HTML", "CSS"] },
  { label: "Frontend", items: ["Progressive Web Apps (PWA)"] },
  { label: "Cloud & DevOps", items: ["AWS S3", "Git", "GitHub", "CI/CD"] },
  { label: "Testing", items: ["Unit Testing", "Integration Testing", "End-to-End (E2E) Testing"] },
  { label: "Core Concepts & Security", items: ["OOP", "DBMS", "Role-Based Access Control (RBAC)", "JWT Authentication", "Row-Level Security (RLS)"] },
];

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
    title: "Team Lead and Full Stack Developer Intern",
    place: "CuriousBees, SRMIST",
    text: "Collaborated in a 14-member intern team on an academic collaboration platform, delivered version\u00a02 and tested AWS S3 storage.",
  },
  {
    span: "Jun 2025 – May 2027",
    from: 2025.45,
    to: 2027,
    title: "Master of Computer Applications (MCA)",
    place: "SRM Institute of Science and Technology",
    text: "CGPA: 8.71/10",
  },
  {
    span: cloudInternship.year,
    from: 2025.75,
    to: 2026,
    title: cloudInternship.name,
    place: cloudInternship.place,
    text: cloudInternship.text,
  },
  {
    span: course.year,
    from: 2025.12,
    to: 2025.12,
    title: course.name,
    place: course.place,
    text: course.text,
  },
  {
    span: "Jun 2021 – Apr 2025",
    from: 2021.45,
    to: 2025.3,
    title: "Bachelor of Computer Applications (BCA)",
    place: "Thiruvalluvar University",
  },
];

/** The About page tells it in more detail, newest first. */
export const experience: { place: string; title: string; span: string; text: string; points: { id?: ProjectId; text: string }[] }[] = [
  {
    place: "Three web apps",
    title: "Full Stack Developer",
    span: "Sep to Nov 2026",
    text: "Campus tools for the moments when many people click at once.",
    points: [
      { id: "electify", text: "elective registration that gives the last seat to one student, with 140+ automated tests" },
      { id: "eventdeck", text: "event booking with 10-minute holds, QR tickets and Razorpay payments in test mode" },
      { id: "gq", text: "check-in with a QR code that changes every ten seconds and a check on location" },
    ],
  },
  {
    place: "CuriousBees",
    title: journey[0].title,
    span: "25 May to 25 August 2026, SRMIST",
    text: "An academic collaboration platform for scholars, supervisors and university admins.",
    points: [
      { text: "Worked in a team of 14 interns on scholar-supervisor applications, Ph.D. research tracking, publications and governance" },
      { text: "Developed NestJS APIs and Prisma models for the role-based workflows of scholars, supervisors and admins" },
      { text: "Added audit logging for administrative actions" },
      { text: "Tested AWS S3 storage and contributed to the version\u00a02 handoff for university deployment" },
    ],
  },
  {
    place: "AICTE–EduSkills",
    title: "Cloud Virtual Intern",
    span: `${cloudInternship.year}, SRMIST`,
    text: "Completed a 10-week virtual internship on the AWS Academy curriculum.",
    points: [],
  },
];

export const education: { label: string; title: string; place: string; note: string }[] = [
  { label: "MCA", title: "Master of Computer Applications", place: "SRM Institute of Science and Technology", note: "Jun 2025 – May 2027, CGPA 8.71/10" },
  { label: "BCA", title: "Bachelor of Computer Applications", place: "Thiruvalluvar University", note: "Jun 2021 – Apr 2025" },
  { label: "Course", title: course.name, place: course.place, note: course.year },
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

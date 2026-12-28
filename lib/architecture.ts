import type { projects } from "./content";

type Proof = { title: string; text: string; file: string; lines: string };
/** `at` names the part of the system the request has reached. */
export type Step = Proof & { at: string };
export type System = {
  id: (typeof projects)[number]["id"];
  lead: string;
  /** From the screen down to the data. The parts of a layer stand side by side in this order. */
  layers: { name: string; parts: string[] }[];
  /** What one request goes through. No two steps in a row are at the same part. */
  journeys: { name: string; steps: Step[] }[];
  decisions: Proof[];
};

/** Read off the code at the commit each project is pinned to in content.ts. Lines are checked by hand when that moves. */
export const systems: System[] = [
  {
    id: "eventdeck",
    lead: "One Next.js app sells the tickets, takes the payment and checks people in at the door.",
    layers: [
      { name: "In the browser", parts: ["Event page", "Booking page", "Door scanner"] },
      { name: "Next.js on the server", parts: ["Server Action", "Route handlers", "Webhook"] },
      { name: "The rules", parts: ["Bookings", "Payments", "Check-in"] },
      { name: "Data and services", parts: ["PostgreSQL", "Realtime", "Razorpay"] },
    ],
    journeys: [
      {
        name: "Book a seat",
        steps: [
          {
            at: "Event page",
            title: "One key for one booking",
            text: "The page makes up a key when it opens and sends it along. Press the button twice and it is still one booking.",
            file: "src/components/events/ticket-selector.tsx",
            lines: "L76-L83",
          },
          {
            at: "Server Action",
            title: "Who is asking, and for what?",
            text: "The server reads the session again and checks the shape of what came in before anything else happens.",
            file: "src/app/actions/bookings.ts",
            lines: "L10-L23",
          },
          {
            at: "Bookings",
            title: "The rules are checked",
            text: "Is registration open, may this person come, and do they hold fewer than four tickets? Prices are read from the database.",
            file: "src/lib/server/bookings.ts",
            lines: "L149-L194",
          },
          {
            at: "PostgreSQL",
            title: "Seats are taken only if they fit",
            text: "One update adds the seats while the total stays within the tier's capacity. If one tier is full, the whole booking is undone.",
            file: "src/lib/server/bookings.ts",
            lines: "L30-L48",
          },
          {
            at: "Booking page",
            title: "Ten minutes to pay",
            text: "A paid booking holds its seats for ten minutes. After that they go back on sale.",
            file: "src/lib/server/bookings.ts",
            lines: "L206-L223",
          },
        ],
      },
      {
        name: "Pay for it",
        steps: [
          {
            at: "Booking page",
            title: "The browser never names a price",
            text: "It sends the booking's id and nothing else.",
            file: "src/app/api/payments/order/route.ts",
            lines: "L8-L16",
          },
          {
            at: "Payments",
            title: "The amount comes from the booking",
            text: "An order that is still open for the same amount is used again, so trying twice does not make two.",
            file: "src/lib/server/payments.ts",
            lines: "L24-L87",
          },
          {
            at: "Razorpay",
            title: "Razorpay takes the payment",
            text: "In test mode only. If someone sets a live key, payments switch off.",
            file: "src/lib/razorpay.ts",
            lines: "L8-L21",
          },
          {
            at: "Webhook",
            title: "Is this really Razorpay?",
            text: "The signature is worked out again over the exact bytes that came in. A message that was already handled is answered and dropped.",
            file: "src/app/api/webhooks/razorpay/route.ts",
            lines: "L19-L34",
          },
          {
            at: "PostgreSQL",
            title: "Paid once, tickets once",
            text: "The payment and the booking are locked together. The same payment arriving again changes nothing.",
            file: "src/lib/server/payments.ts",
            lines: "L111-L140",
          },
          {
            at: "Realtime",
            title: "The open page hears about it",
            text: "The booking page listens for changes to its own booking and refreshes itself.",
            file: "src/components/bookings/live-refresh.tsx",
            lines: "L13-L18",
          },
          {
            at: "Booking page",
            title: "The tickets are there",
            text: "Each ticket gets its own QR code. All it holds is a random code: no name, no number.",
            file: "src/lib/domain/tokens.ts",
            lines: "L15-L19",
          },
        ],
      },
      {
        name: "Scan at the door",
        steps: [
          {
            at: "Door scanner",
            title: "A phone reads the code",
            text: "The camera sends the code on. If it does not work, the ticket number can be typed in.",
            file: "src/components/organizer/scanner.tsx",
            lines: "L45-L58",
          },
          {
            at: "Route handlers",
            title: "Who is scanning?",
            text: "Only a signed-in person gets through, and what they send has to have the right shape.",
            file: "src/app/api/checkin/route.ts",
            lines: "L8-L17",
          },
          {
            at: "Check-in",
            title: "May they scan at this event?",
            text: "Asked again on every scan, so a helper who is removed is out at once. Then the ticket is checked: right event, paid, on time.",
            file: "src/lib/server/moderators.ts",
            lines: "L11-L29",
          },
          {
            at: "PostgreSQL",
            title: "The first scan wins",
            text: "A ticket fits into the check-in table only once, even if two phones scan it in the same moment.",
            file: "src/lib/server/checkin.ts",
            lines: "L66-L71",
          },
          {
            at: "Door scanner",
            title: "The second one is told",
            text: "It shows who scanned the ticket first, and when.",
            file: "src/lib/server/checkin.ts",
            lines: "L85-L98",
          },
        ],
      },
    ],
    decisions: [
      {
        title: "The database has the last word",
        text: "Capacity, payments and check-ins are each limited in the table itself. A mistake in the code above is refused there.",
        file: "src/db/schema.ts",
        lines: "L266-L269",
      },
      {
        title: "Everything may arrive twice",
        text: "Buttons are pressed twice and webhooks are sent again. Each step can be repeated without doing its work twice.",
        file: "src/app/api/webhooks/razorpay/route.ts",
        lines: "L14-L18",
      },
      {
        title: "The rules stand on their own",
        text: "Pricing is plain TypeScript without a database, so a unit test can check it by itself.",
        file: "src/lib/domain/pricing.ts",
        lines: "L6-L25",
      },
    ],
  },
  {
    id: "curiousbees",
    lead: "A web app and an API for scholars, supervisors and administrators, built in a team of 14.",
    layers: [
      { name: "Next.js web app", parts: ["Scholar", "Supervisor", "Admin"] },
      { name: "At the door of the API", parts: ["Token guard", "Role guard"] },
      { name: "NestJS modules", parts: ["Requests", "Mail", "Audit log"] },
      { name: "Data and services", parts: ["PostgreSQL", "Supabase Auth", "Brevo"] },
    ],
    journeys: [
      {
        name: "Sign-in check",
        steps: [
          {
            at: "Scholar",
            title: "Every call carries a token",
            text: "The web app adds the token from Supabase to each request it sends to the API.",
            file: "apps/web/src/lib/api-client.ts",
            lines: "L32-L41",
          },
          {
            at: "Token guard",
            title: "No token, no entry",
            text: "A guard stands in front of every route that needs a signed-in person. Without a token the request ends here.",
            file: "apps/api/src/auth/supabase.guard.ts",
            lines: "L26-L36",
          },
          {
            at: "Supabase Auth",
            title: "Is the token real?",
            text: "Supabase is asked whose it is. An invalid or expired one is turned away.",
            file: "apps/api/src/auth/supabase.service.ts",
            lines: "L42-L71",
          },
          {
            at: "PostgreSQL",
            title: "Who is this here?",
            text: "The person is looked up in the platform's own records. A suspended account gets no further.",
            file: "apps/api/src/auth/supabase.guard.ts",
            lines: "L42-L131",
          },
          {
            at: "Role guard",
            title: "May this role do that?",
            text: "Each route names the roles it accepts: scholar, supervisor or administrator.",
            file: "apps/api/src/auth/roles/roles.guard.ts",
            lines: "L10-L30",
          },
        ],
      },
      {
        name: "Ask a supervisor",
        steps: [
          {
            at: "Scholar",
            title: "A scholar picks a supervisor",
            text: "The request can carry a message.",
            file: "apps/web/src/store/useStore.ts",
            lines: "L1421-L1427",
          },
          {
            at: "Role guard",
            title: "Only scholars may ask",
            text: "The route says so, and the guard holds everyone to it.",
            file: "apps/api/src/supervisor-requests/requests.controller.ts",
            lines: "L23-L34",
          },
          {
            at: "Requests",
            title: "Is there room?",
            text: "A supervisor with a full group cannot be asked, and a scholar can have only one request waiting.",
            file: "apps/api/src/supervisor-requests/requests.service.ts",
            lines: "L63-L82",
          },
          {
            at: "PostgreSQL",
            title: "Both changes, or neither",
            text: "The request is saved and the scholar's account marked as waiting in one transaction.",
            file: "apps/api/src/supervisor-requests/requests.service.ts",
            lines: "L84-L104",
          },
          {
            at: "Mail",
            title: "The scholar does not wait for the e-mail",
            text: "It is written and sent on the side. Whether it went out is noted in the audit log.",
            file: "apps/api/src/supervisor-requests/requests.service.ts",
            lines: "L106-L127",
          },
          {
            at: "Brevo",
            title: "Brevo delivers it",
            text: "All of the platform's mail goes through one function that says if it was sent, failed or not set up.",
            file: "apps/api/src/users/mail.service.ts",
            lines: "L34-L88",
          },
        ],
      },
      {
        name: "Approve a scholar",
        steps: [
          {
            at: "Supervisor",
            title: "The supervisor accepts",
            text: "One button on the page of the request.",
            file: "apps/web/src/app/(portal)/supervisor/requests/[id]/page.tsx",
            lines: "L74-L84",
          },
          {
            at: "Role guard",
            title: "Only supervisors may accept",
            text: "The same guard, another role.",
            file: "apps/api/src/supervisor-requests/requests.controller.ts",
            lines: "L42-L46",
          },
          {
            at: "Requests",
            title: "Is it theirs, and still open?",
            text: "A supervisor can accept only requests sent to them, and each one only once.",
            file: "apps/api/src/supervisor-requests/requests.service.ts",
            lines: "L256-L262",
          },
          {
            at: "PostgreSQL",
            title: "Counted again, then linked",
            text: "The group may have filled up since. The limit is checked again in the transaction that links the two.",
            file: "apps/api/src/supervisor-requests/requests.service.ts",
            lines: "L268-L315",
          },
          {
            at: "Audit log",
            title: "It is written down",
            text: "Who accepted which request, and for which scholar.",
            file: "apps/api/src/supervisor-requests/requests.service.ts",
            lines: "L336-L343",
          },
          {
            at: "Admin",
            title: "And can be looked up",
            text: "Administrators search the log by person, action, role and date, a page at a time.",
            file: "apps/api/src/admin/audit.service.ts",
            lines: "L10-L80",
          },
        ],
      },
    ],
    decisions: [
      {
        title: "One repository, one set of rules",
        text: "Web app and API share their types and limits. How many scholars a supervisor guides by default is written down once.",
        file: "packages/constants/src/index.ts",
        lines: "L9-L10",
      },
      {
        title: "Two guards, two questions",
        text: "Who are you, and may you? Kept apart, each stays short enough to read in one go, and a route only names its roles.",
        file: "apps/api/src/auth/roles/roles.guard.ts",
        lines: "L10-L30",
      },
      {
        title: "Two containers, not one",
        text: "The web app and the API are packed separately, so one can be updated while the other keeps running.",
        file: "Dockerfile.api",
        lines: "L5-L60",
      },
    ],
  },
];

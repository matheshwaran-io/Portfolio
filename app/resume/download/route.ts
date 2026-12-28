import { readFileSync } from "node:fs";
import { join } from "node:path";
import { person } from "@/lib/content";

const pdf = readFileSync(join(process.cwd(), "public/resume.pdf"));

/** Phones and the browsers inside other apps ignore the `download` on a link. This header is what makes them save the file. */
export const GET = () =>
  new Response(pdf, {
    headers: {
      // Not named as a PDF: Safari on an iPhone opens a PDF in place of the page, whatever the next header says.
      "content-type": "application/octet-stream",
      "content-disposition": `attachment; filename="${person.resumeFile}"`,
      "x-robots-tag": "noindex",
    },
  });

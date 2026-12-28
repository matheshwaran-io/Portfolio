import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const folder = join(process.cwd(), "public");
const picture = `/resume/${createHash("sha256").update(readFileSync(join(folder, "resume.pdf"))).digest("hex").slice(0, 8)}.avif`;

/** What scripts/resume.mjs drew from this very PDF. Without it, links to the résumé open the PDF, so nobody reads an old one. */
export const resumePicture = existsSync(join(folder, picture)) ? picture : null;

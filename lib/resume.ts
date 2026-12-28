import { existsSync } from "node:fs";
import { join } from "node:path";

// The résumé link appears once public/resume.pdf exists. Checked when the site is built.
export const hasResume = existsSync(join(process.cwd(), "public", "resume.pdf"));

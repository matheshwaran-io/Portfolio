// Draws the picture of the resume that the resume window shows. Run it after replacing public/resume.pdf, on a Mac: node scripts/resume.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const folder = mkdtempSync(join(tmpdir(), "resume-"));
execFileSync("qlmanage", ["-t", "-s", "3400", "-o", folder, "public/resume.pdf"], { stdio: "ignore" });
// Named after the PDF, as lib/resume.ts expects it.
const name = createHash("sha256").update(readFileSync("public/resume.pdf")).digest("hex").slice(0, 8);
for (const old of readdirSync("public/resume")) rmSync(join("public/resume", old));
console.log(await sharp(join(folder, "resume.pdf.png")).flatten({ background: "#fff" }).resize(2200).avif({ quality: 55 }).toFile(`public/resume/${name}.avif`));
rmSync(folder, { recursive: true });

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distRoot = join(repoRoot, ".site-dist");
const generatedAssets = join(repoRoot, "assets", "build");
const publicFiles = [
  ".nojekyll",
  "index.html",
  "message-sent.html",
  "resume.html",
  "work.html",
  "404.html",
  "robots.txt",
  "sitemap.xml",
  "favicon.svg",
  "apple-touch-icon.png",
  "gary-virk-resume.pdf",
  "site.webmanifest"
];
const publicDirectories = [
  ["assets/build", generatedAssets],
  ["work", join(repoRoot, "work")],
  ["work-assets", join(repoRoot, "work-assets")]
];

if (!existsSync(distRoot)) {
  throw new Error("No .site-dist build found. Run pnpm build and pnpm validate first.");
}

const builtCname = readFileSync(join(distRoot, "CNAME"), "utf8").trim();
const rootCname = readFileSync(join(repoRoot, "CNAME"), "utf8").trim();
if (builtCname !== "garyvirk.com" || rootCname !== "garyvirk.com") {
  throw new Error("CNAME safety check failed. Expected garyvirk.com in source and root.");
}

for (const relativePath of publicFiles) {
  const source = join(distRoot, relativePath);
  if (!existsSync(source)) {
    throw new Error(`Expected build output is missing: ${relativePath}`);
  }
  cpSync(source, join(repoRoot, basename(relativePath)));
}

for (const [relativePath, destination] of publicDirectories) {
  const source = join(distRoot, relativePath);
  if (!existsSync(source)) {
    throw new Error(`Expected build output is missing: ${relativePath}`);
  }
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  cpSync(source, destination, { recursive: true });
}

console.log("Published allowlisted build output to the GitHub Pages root.");

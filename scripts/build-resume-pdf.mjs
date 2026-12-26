// Prints the built resume page to _site-public/gary-virk-resume.pdf.
// Run it after a change to the resume, then build again: pnpm resume:pdf
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resumeFingerprint } from "./resume-text.mjs";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distRoot = join(repoRoot, ".site-dist");
const output = join(repoRoot, "_site-public", "gary-virk-resume.pdf");
const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".svg": "image/svg+xml" };

// A printed link keeps the address of the page it was printed from, so links to
// other pages of the site must name the site, not this temporary server.
const site = "https://garyvirk.com";
const withSiteLinks = (html) => html.replace(/(<a\b[^>]*\shref=")\/(?!\/)/g, `$1${site}/`);

const server = createServer((request, response) => {
  try {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const file = readFileSync(join(distRoot, path));
    const body = extname(path) === ".html" ? withSiteLinks(file.toString("utf8")) : file;
    response.writeHead(200, { "Content-Type": types[extname(path)] ?? "application/octet-stream" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const profile = mkdtempSync(join(tmpdir(), "resume-pdf-"));
const draft = join(profile, "resume.pdf");
try {
  const code = await new Promise((done, fail) => {
    const run = spawn(chrome, [
      "--headless", "--disable-gpu", "--no-first-run", "--no-pdf-header-footer", "--virtual-time-budget=4000",
      `--user-data-dir=${profile}`, `--print-to-pdf=${draft}`, `http://127.0.0.1:${server.address().port}/resume.html`
    ], { stdio: "ignore", timeout: 60_000 });
    run.on("error", fail);
    run.on("exit", done);
  });
  if (code !== 0) throw new Error(`Chrome could not print the resume (exit code ${code}).`);
  const pdf = readFileSync(draft);
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
  if (pages !== 1) throw new Error(`The resume must fit on one page. It has ${pages}.`);
  writeFileSync(output, pdf);
  writeFileSync(
    join(repoRoot, "scripts", "resume-pdf.json"),
    `${JSON.stringify({ page: resumeFingerprint(readFileSync(join(distRoot, "resume.html"), "utf8")) }, null, 2)}\n`
  );
  console.log(`Saved gary-virk-resume.pdf, one page, ${pdf.length} bytes.`);
} finally {
  server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

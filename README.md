# garyvirk.com

Personal technical portfolio for Gary Virk, hosted at
[garyvirk.com](https://garyvirk.com) with GitHub Pages.

## Architecture

The authored source is a static Astro site with typed content, native CSS, and
small TypeScript interactions. Essential content is rendered as HTML and
remains available without JavaScript.

- `_site-src/`: pages, components, styles, scripts, and typed portfolio data
- `_site-public/`: root-level static files copied into the build
- `assets/`: portrait and social-preview assets
- `scripts/`: build validation and allowlisted root publishing
- `.site-dist/`: temporary local build, ignored by Git
- `index.html`, `resume.html`, `work.html`, and `work/`: generated Pages output
- `CNAME`: custom-domain binding; keep unchanged

The design is one stylesheet, `_site-src/styles/site.css`, with one typeface
(Instrument Sans), six text sizes, and two weights. Every page shares the same
header and footer. Each project has a cover drawing in `_site-src/data/covers.ts`,
all in one dark style: coral marks the fault, green marks the recorded fix, and
slate marks a playbook. A lab drawing has one layer for each recorded state.

Each lab page opens with a workbench (`_site-src/components/Workbench.astro`).
One set of radio buttons moves the drawing, the checkpoints, and the output
together, with or without JavaScript. The output lines are kept in
`_site-src/data/bench.ts`, and the checks fail if a line is not in the published
file it links to. `scripts/lab-results.mjs` reads the published files and works
out what every checkpoint should say, and the checks fail if a page says
anything else. Text labelled "Captured in the lab" must be word for word in its
record. All other excerpts are labelled as summaries.

`gary-virk-resume.pdf` is printed from the resume page. After changing the
resume, run `pnpm build && pnpm resume:pdf && pnpm build`. The checks fail if
the PDF no longer matches the page, or if one of its links does not point to the
live site.

Page wording is kept in `_site-src/data/case-copy.ts`. The evidence behind it,
including claims, artifacts, checksums, and limits, is kept in
`_site-src/data/projects.ts`. The Work page lists executed labs and
documentation-based playbooks in separate sections.

Project repositories remain private. The website contains only selected,
sanitized evidence excerpts that are appropriate for public review.

## Local development

Node.js 22.12 or newer and pnpm are required.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Production checks:

```bash
pnpm build
pnpm validate
```

## Deployment

GitHub Pages serves the repository root from `main`. The deployment helper
pulls current changes, installs locked dependencies, builds and validates the
site, copies only approved generated files into the root, stages an explicit
allowlist, commits, and pushes:

```bash
./deploy.sh "Refine portfolio content and structure"
```

The script refuses to deploy from a branch other than `main`.

## Public content rules

Use synthetic lab data, sanitized diagrams, selected command output, and clear
scope boundaries. Do not publish private screenshots, identifiers, phone
numbers, home addresses, employer records, credentials, internal reference
files, or unfinished work described as complete.

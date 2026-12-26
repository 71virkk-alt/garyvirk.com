import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { labResults } from "./lab-results.mjs";
import { resumeFingerprint } from "./resume-text.mjs";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distRoot = join(repoRoot, ".site-dist");
const errors = [];
const { projects } = await import(new URL("../_site-src/data/projects.ts", import.meta.url));
const { claimRegister, credentials, resumePdf, skills } = await import(
  new URL("../_site-src/data/site.ts", import.meta.url)
);
const { caseCopy, fixedOutputs, homeLabs, keyLines, leadLab } = await import(
  new URL("../_site-src/data/case-copy.ts", import.meta.url)
);
const { covers, draw } = await import(new URL("../_site-src/data/covers.ts", import.meta.url));
const { bench } = await import(new URL("../_site-src/data/bench.ts", import.meta.url));
const { inventoryStates } = await import(new URL("../_site-src/data/inventory.ts", import.meta.url));
const deployScript = readFileSync(join(repoRoot, "deploy.sh"), "utf8");
const stylesheet = readFileSync(join(repoRoot, "_site-src/styles/site.css"), "utf8");

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function read(relativePath) {
  const absolutePath = join(distRoot, relativePath);
  assert(existsSync(absolutePath), `Missing build output: ${relativePath}`);
  return existsSync(absolutePath) ? readFileSync(absolutePath, "utf8") : "";
}

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = join(directory, entry.name);
    return entry.isDirectory() ? walk(absolutePath) : [absolutePath];
  });
}

function isDownloadableExecutionArtifact(artifact) {
  return Boolean(artifact?.download && artifact.proofValue === "execution");
}

assert(existsSync(distRoot), "Build directory .site-dist does not exist.");
assert(existsSync(join(distRoot, ".nojekyll")), "Build output must include .nojekyll.");
assert(
  /\bwork\.html\b/.test(deployScript) &&
    /\bmessage-sent\.html\b/.test(deployScript) &&
    /\bwork\s+work-assets\b/.test(deployScript),
  "deploy.sh must stage the work index, message confirmation, generated routes, and their public assets."
);

const projectSlugs = new Set();
const publisherHosts = new Map([
  ["Microsoft Learn", "learn.microsoft.com"],
  ["Microsoft Support", "support.microsoft.com"],
  ["Apple Platform Deployment", "support.apple.com"],
  ["Dell Support", "www.dell.com"]
]);

for (const project of projects) {
  assert(!projectSlugs.has(project.slug), `Duplicate project slug: ${project.slug}.`);
  projectSlugs.add(project.slug);

  const claimIds = new Set(project.claims.map((claim) => claim.id));
  const evidenceIds = new Set(project.evidence.map((artifact) => artifact.id));
  const evidenceById = new Map(project.evidence.map((artifact) => [artifact.id, artifact]));
  const sourceIds = new Set((project.sources ?? []).map((source) => source.id));

  assert(claimIds.size === project.claims.length, `${project.slug} has duplicate claim IDs.`);
  assert(evidenceIds.size === project.evidence.length, `${project.slug} has duplicate evidence IDs.`);
  assert(sourceIds.size === (project.sources ?? []).length, `${project.slug} has duplicate source IDs.`);

  for (const claim of project.claims) {
    for (const evidenceRef of claim.evidenceRefs) {
      assert(evidenceIds.has(evidenceRef), `${project.slug} claim ${claim.id} has an invalid evidence reference: ${evidenceRef}.`);
    }
    for (const sourceRef of claim.sourceRefs ?? []) {
      assert(sourceIds.has(sourceRef), `${project.slug} claim ${claim.id} has an invalid source reference: ${sourceRef}.`);
    }
    if (claim.verification === "source-cited") {
      assert(
        (claim.sourceRefs ?? []).length > 0,
        `${project.slug} source-cited claim ${claim.id} has no supporting source reference.`
      );
    }
    if (["verified", "lab-demonstrated"].includes(claim.verification)) {
      assert(
        claim.evidenceRefs.some((evidenceRef) =>
          isDownloadableExecutionArtifact(evidenceById.get(evidenceRef))
        ),
        `${project.slug} claim ${claim.id} has no downloadable execution-proof artifact.`
      );
    }
  }

  for (const artifact of project.evidence) {
    for (const claimId of artifact.claimIds) {
      assert(claimIds.has(claimId), `${project.slug} artifact ${artifact.id} has an invalid claim reference: ${claimId}.`);
    }
    if (artifact.src) {
      assert(Boolean(artifact.alt), `${project.slug} artifact ${artifact.id} has an image without alternative text.`);
      assert(
        Number.isFinite(artifact.width) && Number.isFinite(artifact.height),
        `${project.slug} artifact ${artifact.id} has no intrinsic image dimensions.`
      );
    }
    if (artifact.download) {
      const publicArtifactPath = join(distRoot, artifact.download.replace(/^\//, ""));
      assert(
        artifact.download.startsWith("/work-assets/"),
        `${project.slug} artifact ${artifact.id} has a download outside the public evidence directory.`
      );
      assert(
        existsSync(publicArtifactPath),
        `${project.slug} artifact ${artifact.id} points to a missing download: ${artifact.download}.`
      );
      if (artifact.sha256 && existsSync(publicArtifactPath)) {
        const actualSha256 = createHash("sha256")
          .update(readFileSync(publicArtifactPath))
          .digest("hex");
        assert(
          actualSha256 === artifact.sha256,
          `${project.slug} artifact ${artifact.id} does not match its declared SHA-256.`
        );
      }
    }
    if (isDownloadableExecutionArtifact(artifact)) {
      assert(
        ["captured", "derived"].includes(artifact.origin),
        `${project.slug} downloadable execution artifact ${artifact.id} must have captured or derived origin.`
      );
      if (["E3", "E4"].includes(project.status.evidenceLevel)) {
        assert(
          /^[a-f0-9]{64}$/i.test(artifact.sha256 ?? ""),
          `${project.slug} downloadable execution artifact ${artifact.id} must declare a valid SHA-256 at ${project.status.evidenceLevel}.`
        );
      }
    }
    if (artifact.origin === "generated") {
      assert(artifact.role === "generated-illustration", `${project.slug} generated artifact ${artifact.id} has the wrong role.`);
      assert(artifact.proofValue === "explanation", `${project.slug} generated artifact ${artifact.id} is presented as execution proof.`);
      assert(artifact.claimIds.length === 0, `${project.slug} generated artifact ${artifact.id} supports a public claim.`);
    }
  }

  if (project.visualization) {
    const nodeIds = new Set(project.visualization.nodes.map((node) => node.id));
    const stateIds = new Set(project.visualization.states.map((state) => state.id));
    assert(nodeIds.size === project.visualization.nodes.length, `${project.slug} visualization has duplicate node IDs.`);
    assert(stateIds.size === project.visualization.states.length, `${project.slug} visualization has duplicate state IDs.`);
    assert(project.visualization.states.length >= 2, `${project.slug} visualization has fewer than two states.`);
    for (const state of project.visualization.states) {
      for (const nodeId of Object.keys(state.checks)) {
        assert(nodeIds.has(nodeId), `${project.slug} visualization state ${state.id} references an unknown node: ${nodeId}.`);
      }
      for (const artifactId of state.artifactIds) {
        assert(evidenceIds.has(artifactId), `${project.slug} visualization state ${state.id} references an unknown artifact: ${artifactId}.`);
      }
    }
  }

  for (const source of project.sources ?? []) {
    const expectedHost = publisherHosts.get(source.publisher);
    assert(Boolean(expectedHost), `${project.slug} has an unsupported source publisher: ${source.publisher}.`);
    let host = "";
    try {
      host = new URL(source.url).hostname;
    } catch {
      assert(false, `${project.slug} source ${source.id} has an invalid URL.`);
    }
    assert(host === expectedHost, `${project.slug} source ${source.id} publisher does not match ${host}.`);
  }

  if (project.releaseState === "withheld") {
    assert(project.status.publication === "Withheld", `${project.slug} is withheld without a withheld publication status.`);
    assert(project.status.evidenceLevel === "E0", `${project.slug} is withheld without E0 evidence.`);
    assert(project.claims.length === 0, `${project.slug} is withheld but still has public claims.`);
    assert(project.evidence.length === 0, `${project.slug} is withheld but still has public evidence.`);
  }

  if (project.kind === "technical-note") {
    assert(project.releaseState === "published", `${project.slug} technical note is not in the published set.`);
    assert(project.tier === "technical-note", `${project.slug} has the wrong technical-note tier.`);
    assert(project.status.completion === "Research note", `${project.slug} has an unsupported completion status.`);
    assert(project.status.execution === "Not an executed lab", `${project.slug} implies runtime execution.`);
    assert(project.status.publication === "Cited sources and labelled aids", `${project.slug} has the wrong publication status.`);
    assert(project.status.evidenceLevel === "source-cited", `${project.slug} must use source-cited evidence.`);
    assert((project.sources ?? []).length >= 2, `${project.slug} must cite at least two primary sources.`);
    for (const claim of project.claims) {
      assert(claim.verification === "source-cited", `${project.slug} contains a non-source-cited claim.`);
    }
    for (const artifact of project.evidence) {
      assert(artifact.role === "deterministic-illustration", `${project.slug} artifact ${artifact.id} has a misleading evidence role.`);
      assert(artifact.privacyClass === "public-sanitized", `${project.slug} artifact ${artifact.id} is not public-sanitized.`);
    }
  }

  if (project.kind === "executed-lab" && project.releaseState === "published") {
    assert(project.status.completion === "Complete within stated scope", `${project.slug} published lab is not complete within scope.`);
    assert(project.status.publication === "Selected evidence on this page", `${project.slug} published lab has the wrong evidence status.`);
    assert(["E2", "E3", "E4"].includes(project.status.evidenceLevel), `${project.slug} published lab has an unsupported evidence level.`);
    assert(
      project.evidence.some(isDownloadableExecutionArtifact),
      `${project.slug} published lab has no downloadable execution-proof artifact.`
    );
  }
}

const dhcpProject = projects.find((project) => project.slug === "dhcp-failure-isolation");
const dhcpStates = new Map(
  (dhcpProject?.visualization?.states ?? []).map((state) => [state.id, state.artifactIds])
);
for (const [stateId, artifactId] of [
  ["no-offer", "dhcp-no-offer"],
  ["wrong-options", "dhcp-wrong-options"],
  ["two-servers", "dhcp-faults"]
]) {
  assert(
    dhcpStates.get(stateId)?.includes(artifactId),
    `DHCP visualization state ${stateId} is not mapped to ${artifactId}.`
  );
}

const home = read("index.html");
const resume = read("resume.html");
const work = read("work.html");
const messageSent = read("message-sent.html");
const notFound = read("404.html");
const robots = read("robots.txt");
const sitemap = read("sitemap.xml");
const cname = read("CNAME").trim();

for (const [name, html] of [
  ["index.html", home],
  ["work.html", work],
  ["resume.html", resume],
  ["message-sent.html", messageSent],
  ["404.html", notFound]
]) {
  assert((html.match(/<h1[\s>]/g) || []).length === 1, `${name} must contain exactly one h1.`);
  assert(html.includes('lang="en"'), `${name} must declare lang="en".`);
  assert(html.includes("Skip to content"), `${name} must include a skip link.`);
}

for (const phrase of [
  "IT support and network troubleshooting</h1>",
  "More labs",
  "Experience",
  "Education",
  "Certifications",
  "Cisco CCNA",
  "CompTIA A+",
  "CompTIA Network+",
  "CompTIA CIOS",
  "Skills",
  "i@garyvirk.com",
  "data-copy-email",
  "Field Service / End-User Support Technician",
  "Experis / Manpower Services Canada Ltd.",
  "Dell Canada assignment at Cummins",
  "May 2023 to December 2025",
  "Diagnose",
  "Deploy and repair",
  "Document",
  "Computer Systems Technician - Networking"
]) {
  assert(home.includes(phrase), `Homepage is missing required content: ${phrase}`);
}
for (const phrase of [
  'action="https://formsubmit.co/i@garyvirk.com"',
  'enctype="multipart/form-data"',
  'name="name"',
  'name="email"',
  'name="message"',
  'name="attachment"',
  'name="_honey"',
  'name="_next" value="https://garyvirk.com/message-sent.html"',
  "This form uses FormSubmit.",
  "Do not include passwords or sensitive personal information"
]) {
  assert(home.includes(phrase), `Homepage contact form is missing: ${phrase}`);
}
assert(!/minlength=/.test(home), "The contact form must not have a length rule it does not explain.");
for (const phrase of [
  "more than three years",
  "Bluum",
  "IT Systems &amp; Network Administration",
  "Cisco Networking Academy",
  "valid to"
]) {
  assert(!home.includes(phrase), `Homepage contains an unverified or retired claim: ${phrase}`);
}

assert(
  messageSent.includes('name="robots" content="noindex, follow"'),
  "Message confirmation page must remain noindex."
);
assert(
  messageSent.includes("Message submitted | Gary Virk") &&
    !messageSent.includes("Message sent | Gary Virk"),
  "Message confirmation metadata overstates delivery."
);
assert(
  !sitemap.includes("https://garyvirk.com/message-sent.html"),
  "Message confirmation page must not appear in the sitemap."
);

assert(
  home.includes('href="/work.html"') && home.includes('href="/resume.html"'),
  "Homepage primary routes are missing."
);

const publishedProjects = projects.filter((project) => project.releaseState === "published");
for (const project of publishedProjects) {
  const copy = caseCopy[project.slug];
  assert(Boolean(copy), `${project.slug} has no page copy.`);
  assert(Boolean(covers[project.slug]), `${project.slug} has no cover drawing.`);
  assert(work.includes(`href="/work/${project.slug}.html"`), `Work index does not link to ${project.slug}.`);
  for (const id of copy?.lead ?? []) {
    assert(project.evidence.some((item) => item.id === id), `${project.slug} copy names an unknown artifact: ${id}.`);
  }
}
const publishedSlugs = new Set(publishedProjects.map((project) => project.slug));
for (const slug of Object.keys(caseCopy)) {
  assert(publishedSlugs.has(slug), `Page copy exists for a project that is not published: ${slug}.`);
}
for (const slug of [leadLab, ...homeLabs]) {
  assert(home.includes(`href="/work/${slug}.html"`), `Homepage does not link to ${slug}.`);
}
const recordedResults = labResults(read);
let stateCount = 0;
// Every lab card has a fault and a fixed state, each with its own short line.
for (const project of publishedProjects) {
  const cover = covers[project.slug];
  const lab = project.kind === "executed-lab";
  assert(
    Boolean(cover?.before && cover?.after) === lab,
    `${project.slug} drawing must have both state captions if it is a lab, and none if it is a playbook.`
  );
  const art = cover ? draw(project.slug) : "";
  assert(
    ['class="fault"', 'class="fixed"'].every((group) => art.includes(group) === lab),
    `${project.slug} drawing must have a fault and a fixed state if it is a lab, and neither if it is a playbook.`
  );
  // On a phone both lines share one row of a card. Different lengths leave a gap.
  for (const line of [cover?.before, cover?.after]) {
    assert(!lab || line?.length <= 28, `${project.slug} card caption is too long for one line on a phone: ${line}`);
  }
  assert(Boolean(project.visualization) === lab && Boolean(bench[project.slug]) === lab, `${project.slug} must have a workbench only if it is a lab.`);
  if (!lab) continue;
  // The drawing, the checkpoints, and the output must cover the same states.
  const { nodes, states } = project.visualization;
  const ids = states.map((state) => state.id).join();
  assert(
    ids === Object.keys(cover.states ?? {}).join() && ids === Object.keys(bench[project.slug]).join(),
    `${project.slug} workbench parts do not cover the same states.`
  );
  const phaseOf = (id) => states.find((state) => state.id === id)?.phase;
  assert(
    cover.card.fault.every((id) => phaseOf(id) === "fault") && phaseOf(cover.card.fixed) === "fixed",
    `${project.slug} card shows a state from the wrong phase.`
  );
  const page = read(`work/${project.slug}.html`);
  for (const state of states) {
    assert(["before", "fault", "fixed"].includes(state.phase), `${project.slug} state ${state.id} has no phase.`);
    // The status and the words must be what the published files show. They are
    // worked out from the files alone, in lab-results.mjs.
    const results = recordedResults[project.slug]?.[state.id] ?? {};
    assert(
      nodes.length === Object.keys(results).length && nodes.length === Object.keys(state.checks).length,
      `${project.slug} state ${state.id} does not cover the same checkpoints as the record.`
    );
    for (const { id } of nodes) {
      assert(
        JSON.stringify(state.checks[id]) === JSON.stringify(results[id]),
        `${project.slug} state ${state.id} says ${state.checks[id]?.join(" ")} for ${id}. The record shows ${results[id]?.join(" ")}.`
      );
    }
    stateCount += 1;
    assert(
      state.artifactIds.length > 0 && state.artifactIds.every((id) => project.evidence.some((item) => item.id === id)),
      `${project.slug} state ${state.id} names an unknown record.`
    );
    assert(page.includes(`id="bench-${state.id}"`), `${project.slug} workbench has no control for ${state.id}.`);
    // Output in the workbench must be real lines of the file it links to.
    for (const { file, name, lines } of bench[project.slug][state.id] ?? []) {
      const recorded = read(file.slice(1)).split(/\r?\n/).map((line) => line.trim());
      assert(page.includes(`href="${file}">${name}</a>`), `${project.slug} does not link the output of ${state.id}: ${file}.`);
      for (const line of lines) {
        assert(
          typeof line === "string"
            ? recorded.includes(line)
            : recorded.some((full) => full.includes(line.part) && full !== line.part),
          `${project.slug} output for ${state.id} is not in ${file}: ${line.part ?? line}`
        );
      }
    }
  }
}
assert(stateCount === 34, `Checked ${stateCount} lab states against the records instead of 34.`);
// The homepage table must repeat the same results as the lab page.
for (const state of ["dns-fault", "wrong-network", "retest"]) {
  for (const check of ["gateway", "dns", "tcp"]) {
    const [, says] = recordedResults[leadLab][state][check];
    assert(home.includes(`</svg>${says}</span>`), `Homepage table does not show ${says} for ${state}.`);
  }
  for (const { file } of bench[leadLab][state]) assert(home.includes(`href="${file}"`), `Homepage table does not link ${file}.`);
}
assert(
  new Set([leadLab, ...homeLabs]).size === 7 && homeLabs.length === 6 && home.includes('id="labs-fixed"'),
  "Homepage must show one lab in full and six more with a fault and fix switch."
);
// Pointing at a card, or moving to it with the keyboard, must not show another
// state than the one that is chosen.
assert(
  !/:(?:hover|focus-visible)[^{}]*\{[^}]*--now/.test(stylesheet) && !/:(?:hover|focus-visible)[^{}]*\.(?:swap|fixed|fault|pulse|rule)\b/.test(stylesheet),
  "Hover or focus changes a lab drawing."
);
const intro = home.match(/<p class="intro">[\s\S]*?<\/p>/)?.[0].replace(/\s+/g, " ") ?? "";
for (const phrase of ["Cummins", "Dell laptops", "more than two and a half years on site", "ServiceNow", "Windows users"]) {
  assert(intro.includes(phrase), `Homepage introduction is missing: ${phrase}.`);
}
assert(!intro.includes("<strong"), "Homepage introduction has bold text in the middle of a sentence.");
assert(
  home.indexOf('id="experience"') < home.indexOf('id="case-title"') && home.indexOf('id="case-title"') < home.indexOf('id="work"'),
  "The homepage must lead with paid work, then the Windows lab, then the other labs."
);
const opening = home.slice(home.indexOf("<main"), home.indexOf('id="work"'));
assert((opening.match(/Mississauga/g) || []).length === 1, "The top of the homepage must name Mississauga once.");
assert(
  /<figcaption[^>]*>Mississauga, ON · Open to IT support &amp; networking roles<\/figcaption>/.test(home),
  "Portrait caption has changed."
);
// The inventory rows on the page must match the published comparison results.
const inventoryRoot = join(distRoot, "work-assets/evidence/network-inventory-v5");
const expectedDevices = JSON.parse(readFileSync(join(inventoryRoot, "expected-inventory.json"), "utf8")).devices;
const driftResults = { changed_ip: "Moved", missing_device: "Missing", new_device: "New, identity uncertain" };
for (const [id, { state, rows }] of Object.entries(inventoryStates)) {
  const record = JSON.parse(readFileSync(join(inventoryRoot, state, "drift.json"), "utf8"));
  const names = new Set([...expectedDevices, ...record.devices].map((device) => device.device_id));
  assert(rows.length === names.size, `${id} does not list every device in the record.`);
  for (const row of rows) {
    const drift = record.drift.filter((item) => item.device_id === row.device).map((item) => item.type);
    assert(
      row.expected === expectedDevices.find((device) => device.device_id === row.device)?.addresses[0] &&
        row.found === record.devices.find((device) => device.device_id === row.device)?.addresses[0].address &&
        row.result === (drift.map((type) => driftResults[type]).find(Boolean) ?? "Matches") &&
        drift.includes("uncertain_observation") === row.result.includes("uncertain"),
      `${id} does not match the record for ${row.device}.`
    );
  }
}
const siteScript = readFileSync(join(repoRoot, "_site-src/scripts/site.ts"), "utf8");
assert(
  siteScript.includes('addEventListener("focusout"') && stylesheet.includes("html:not(.ready) .top:has(.menu[open]) { position: relative;"),
  "The phone menu must close when the keyboard leaves it, and must not cover the page without a script."
);
assert(
  stylesheet.includes("html:not(.ready) * { transition: none !important; }") && siteScript.includes('classList.add("ready")'),
  "Fades must stay off until the page is ready, or both drawing states show while it loads."
);
for (const id of fixedOutputs) assert(Boolean(keyLines[id]), `Marked as a fix but has no highlighted line: ${id}.`);
// The redrawn topology must keep every value of the published diagram.
const topologySource = readFileSync(
  join(distRoot, "work-assets/evidence/network-access-control/packet-tracer/topology.svg"),
  "utf8"
);
const aclPage = read("work/network-access-control.html");
for (const value of [
  "edge-r1-pt", "PT8200", "access-sw1", "2960", "802.1Q trunk", "Fa0/1",
  "VLAN 10", "VLAN 20", "VLAN 30", "VLAN 40",
  "10.20.10.0/24", "10.20.20.0/24", "10.20.30.0/24", "10.20.40.0/24",
  "users-pc", "admin-pc", "app-server", "guest-pc"
]) {
  assert(topologySource.includes(value) && aclPage.includes(value), `Redrawn topology does not match the record: ${value}.`);
}
// "Captured in the lab" is only for text that is word for word in the file it
// links to, in the same order. Anything else is a summary and must say so.
for (const { evidence, slug } of publishedProjects.filter((project) => project.kind === "executed-lab")) {
  for (const { id, origin, excerpt, download } of evidence) {
    if (!excerpt || !download) continue;
    const recorded = read(download.slice(1)).split(/\r?\n/).map((line) => line.trim());
    let at = -1;
    const exact = excerpt.split("\n").map((line) => line.trim()).filter(Boolean).every((line) => {
      at = recorded.indexOf(line, at + 1);
      return at >= 0;
    });
    assert(exact === (origin === "captured"), `${slug} labels ${id} as ${origin}, but its text is ${exact ? "" : "not "}word for word in the record.`);
  }
}
// A highlighted line must be a real line of the published excerpt.
for (const [id, lines] of Object.entries(keyLines)) {
  const item = publishedProjects.flatMap((project) => project.evidence).find((entry) => entry.id === id);
  for (const line of lines) {
    assert(item?.excerpt?.split("\n").includes(line), `Highlighted line is not in the excerpt for ${id}: ${line}`);
  }
}
assert(
  (work.match(/<li data-area="(?:networking|endpoint-support|systems)"/g) || []).length ===
    publishedProjects.filter((project) => project.kind === "executed-lab").length,
  "Work index does not list every lab once with a known area."
);
assert(
  (work.match(/<li data-playbook/g) || []).length === publishedProjects.filter((project) => project.kind === "technical-note").length,
  "Work index does not list every playbook once."
);
assert(
  work.indexOf("Troubleshooting labs</h2>") > 0 &&
    work.lastIndexOf("data-area=") < work.indexOf("Support playbooks</h2>") &&
    work.indexOf("Support playbooks</h2>") < work.indexOf("data-playbook"),
  "Work index must list labs and playbooks in two separate sections."
);
// A skill must name where it was used, and any lab it names must be published.
for (const skill of skills) {
  assert(skill.onSite || skill.labs?.length > 0, `Skill has no source: ${skill.name}.`);
  for (const slug of skill.labs ?? []) assert(publishedSlugs.has(slug), `Skill ${skill.name} names an unpublished lab: ${slug}.`);
}
// One note covers how the labs were kept clean. It must stay true: some labs use
// the RFC 5737 ranges and some use private subnets.
const hygiene = work.slice(work.indexOf('id="hygiene-title"')).replace(/\s+/g, " ");
for (const phrase of [
  "RFC 5737",
  "192.0.2.0/24",
  "198.51.100.0/24",
  "or private lab subnets",
  "Playbooks link the vendor documents they follow.",
  "Nothing here comes from an employer’s systems or tickets."
]) {
  assert(hygiene.includes(phrase), `Work index lab hygiene note is missing: ${phrase}`);
}
assert(work.includes("Built from Microsoft, Apple, and Dell documentation."), "Work index does not say where the playbooks come from.");

const publishedPacketEvidencePaths = [
  "work-assets/evidence/dhcp-native-v10/scenarios/baseline.json",
  "work-assets/evidence/dhcp-native-v10/scenarios/no-offer.json",
  "work-assets/evidence/dhcp-native-v10/scenarios/incorrect-options.json",
  "work-assets/evidence/dhcp-native-v10/scenarios/competing-server.json",
  "work-assets/evidence/dhcp-native-v10/scenarios/clean-repeat.json",
  "work-assets/evidence/packet-native-v11/cases/dns-failure/validation.json",
  "work-assets/evidence/packet-native-v11/cases/tcp-reset-retransmission/validation.json",
  "work-assets/evidence/packet-native-v11/cases/arp-duplicate-ip/validation.json",
  "work-assets/evidence/packet-native-v11/cases/icmp-path-mtu/validation.json",
  "work-assets/evidence/packet-native-v11/tool-provenance.json"
];
for (const relativePath of publishedPacketEvidencePaths) {
  assert(existsSync(join(distRoot, relativePath)), `Missing public execution record: ${relativePath}.`);
}
const publishedWindowsEvidencePaths = [
  "work-assets/evidence/windows-native-v6/payload/scenarios/dns-only/failure/transcript.txt",
  "work-assets/evidence/windows-native-v6/payload/scenarios/dns-only/post-correction/transcript.txt",
  "work-assets/evidence/windows-native-v6/payload/scenarios/wrong-static-network/failure/transcript.txt",
  "work-assets/evidence/windows-native-v6/payload/scenarios/wrong-static-network/rollback/transcript.txt",
  "work-assets/evidence/windows-native-v6/payload/summary.json"
];
const publishedAclEvidencePaths = [
  "work-assets/evidence/network-access-control/batfish/baseline-evaluation.json",
  "work-assets/evidence/network-access-control/batfish/baseline-repeat-evaluation.json",
  "work-assets/evidence/network-access-control/batfish/broken-evaluation.json",
  "work-assets/evidence/network-access-control/batfish/corrected-evaluation.json",
  "work-assets/evidence/network-access-control/batfish/input-bindings.json",
  "work-assets/evidence/network-access-control/batfish/rollback-evaluation.json",
  "work-assets/evidence/network-access-control/batfish/sequence-evaluation.json",
  "work-assets/evidence/network-access-control/packet-tracer/cli-transcript.md",
  "work-assets/evidence/network-access-control/packet-tracer/evidence-record.json",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/baseline-users-https-pass.png",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/broken-router-deny-counter.png",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/broken-users-https-timeout.png",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/corrected-router-permit-counter.png",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/corrected-users-https-pass.png",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/rollback-admin-to-server-ping-pass.png",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/rollback-guest-to-admin-denied.png",
  "work-assets/evidence/network-access-control/packet-tracer/screenshots/rollback-users-https-pass.png",
  "work-assets/evidence/network-access-control/packet-tracer/topology.svg",
  "work-assets/evidence/network-access-control/release-manifest.json",
  "work-assets/evidence/network-access-control/source-provenance.json"
];
for (const relativePath of [
  ...publishedWindowsEvidencePaths,
  ...publishedAclEvidencePaths
]) {
  assert(existsSync(join(distRoot, relativePath)), `Missing allowlisted public evidence: ${relativePath}.`);
}
for (const [evidenceDirectory, allowlist] of [
  [
    "work-assets/evidence/dhcp-native-v10",
    publishedPacketEvidencePaths.filter((path) => path.includes("/dhcp-native-v10/"))
  ],
  [
    "work-assets/evidence/packet-native-v11",
    publishedPacketEvidencePaths.filter((path) => path.includes("/packet-native-v11/"))
  ],
  ["work-assets/evidence/windows-native-v6", publishedWindowsEvidencePaths],
  ["work-assets/evidence/network-access-control", publishedAclEvidencePaths]
]) {
  const absoluteDirectory = join(distRoot, evidenceDirectory);
  if (!existsSync(absoluteDirectory)) continue;
  for (const file of walk(absoluteDirectory)) {
    const relativePath = file.slice(distRoot.length + 1);
    assert(
      allowlist.includes(relativePath),
      `Public evidence package contains a non-allowlisted file: ${relativePath}.`
    );
  }
}

const aclManifestPath = join(
  distRoot,
  "work-assets/evidence/network-access-control/release-manifest.json"
);
if (existsSync(aclManifestPath)) {
  const manifest = JSON.parse(readFileSync(aclManifestPath, "utf8"));
  assert(manifest.file_count === 19, "ACL public manifest must index exactly 19 files.");
  assert(manifest.files?.length === 19, "ACL public manifest file list is incomplete.");
  for (const entry of manifest.files ?? []) {
    const artifactPath = join(
      distRoot,
      "work-assets/evidence/network-access-control",
      entry.path
    );
    assert(existsSync(artifactPath), `ACL public manifest points to a missing file: ${entry.path}.`);
    if (!existsSync(artifactPath)) continue;
    assert(statSync(artifactPath).size === entry.bytes, `ACL manifest size mismatch: ${entry.path}.`);
    const actualSha256 = createHash("sha256")
      .update(readFileSync(artifactPath))
      .digest("hex");
    assert(actualSha256 === entry.sha256, `ACL manifest SHA-256 mismatch: ${entry.path}.`);
  }
}

for (const phrase of [
  "Field Service / End-User Support Technician",
  "Experis / Manpower Services Canada Ltd.",
  "Dell Canada assignment at Cummins",
  "May 2023 to December 2025",
  "Computer Systems Technician - Networking",
  "Download PDF",
  "data-print"
]) {
  assert(resume.includes(phrase), `Resume is missing required content: ${phrase}`);
}
assert(!resume.includes("Bluum"), "Resume contains an unverified employment entry.");
assert(!resume.includes("more than three years"), "Resume contains an unsupported duration claim.");
assert(
  [...resume.matchAll(/href="([^"]+\.pdf)"/g)].every(([, href]) => href === resumePdf) && resume.includes(`href="${resumePdf}"`),
  "Resume page must link to its own PDF and no other."
);
const pdfPath = join(distRoot, resumePdf.slice(1));
if (existsSync(pdfPath)) {
  const pdf = readFileSync(pdfPath).toString("latin1");
  assert((pdf.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length === 1, "Resume PDF is not one page.");
  assert(!/\/Users\/|@gmail\.com/i.test(pdf), "Resume PDF contains private information.");
  // Every link in the PDF must work for someone who only has the file.
  const labLinks = [...resume.matchAll(/href="(\/work\/[^"]+\.html)"/g)].map(([, href]) => `https://garyvirk.com${href}`);
  const expected = ["mailto:i@garyvirk.com", "https://garyvirk.com/", "https://www.linkedin.com/in/gary-virk/", ...labLinks].sort();
  const links = [...pdf.matchAll(/\/URI\s*\(([^)]*)\)/g)].map(([, uri]) => uri);
  assert(labLinks.length === 5, "The resume must link to five labs.");
  assert(
    [...new Set(links)].sort().join("\n") === expected.join("\n"),
    `Resume PDF links are wrong: ${[...new Set(links)].filter((link) => !expected.includes(link)).join(", ") || "some are missing"}.`
  );
} else {
  assert(false, "Resume PDF is missing. Run pnpm resume:pdf.");
}
assert(
  JSON.parse(readFileSync(join(repoRoot, "scripts/resume-pdf.json"), "utf8")).page === resumeFingerprint(resume),
  "Resume PDF is older than the resume page. Run pnpm resume:pdf, then build again."
);

const selectedSlugs = [
  "windows-endpoint-readiness",
  "network-access-control",
  "dhcp-failure-isolation",
  "packet-triage-library",
  "network-inventory-drift",
  "tls-service-trust",
  "smb-share-access",
  "reverse-proxy-path",
  "ssh-access-permissions",
  "endpoint-deployment-rollback"
];

for (const slug of selectedSlugs) {
  const casePath = `work/${slug}.html`;
  const casePage = read(casePath);
  const project = projects.find((item) => item.slug === slug);
  assert(casePage.includes('aria-label="Lab summary"'), `${casePath} has no summary.`);
  for (const phrase of ["Lab, ", "How I isolated it", "Outcome &amp; scope"]) {
    assert(casePage.includes(phrase), `${casePath} is missing: ${phrase}`);
  }
  assert(casePage.includes(project.limitation), `${casePath} does not state its scope.`);
  assert(!casePage.includes("My role:"), `${casePath} contains an unsupported personal-ownership label.`);
  // Every published claim must appear, with all of its evidence on the same page.
  for (const claim of project.claims) {
    assert(casePage.includes(claim.publicWording), `${casePath} does not show claim ${claim.id}.`);
    assert(claim.evidenceRefs.length > 0, `${casePath} has no evidence for claim ${claim.id}.`);
    for (const ref of claim.evidenceRefs) {
      assert(casePage.includes(`id="evidence-${ref}"`), `${casePath} does not show evidence ${ref} for claim ${claim.id}.`);
    }
  }
  assert(
    (casePage.match(/id="evidence-/g) || []).length >= 3,
    `${casePath} does not contain enough selected evidence.`
  );
  assert(
    casePage.includes("data-bench") && casePage.indexOf("data-bench") < casePage.indexOf('id="problem"'),
    `${casePath} has no workbench at the top.`
  );
  assert(
    sitemap.includes(`https://garyvirk.com/${casePath}`),
    `sitemap.xml has no URL for ${casePath}.`
  );
}

const deploymentPage = read("work/endpoint-deployment-rollback.html");
assert(
  !deploymentPage.includes("endpoint-deployment-rollback.webp") &&
    !deploymentPage.includes("generated-illustration"),
  "Endpoint deployment case still publishes the removed generic illustration."
);
for (const phrase of [
  "The failed release",
  "Back on 1.0.0",
  "Retest in a new shell",
  "Running it again",
  "Settings and data check",
  "File list",
  "Windows installers, Intune, Configuration Manager, MDM"
]) {
  assert(deploymentPage.includes(phrase), `Endpoint deployment case is missing: ${phrase}`);
}

const technicalNoteSlugs = [
  "macos-enrollment-filevault",
  "laptop-boot-storage-triage",
  "enterprise-wifi-triage"
];
for (const slug of technicalNoteSlugs) {
  const notePath = `work/${slug}.html`;
  const notePage = read(notePath);
  for (const phrase of [
    "Support playbook, ",
    "Based on",
    "are out of scope.",
    "Sources"
  ]) {
    assert(notePage.includes(phrase), `${notePath} is missing: ${phrase}`);
  }
  // A playbook must never look like a lab.
  for (const phrase of ["Captured in the lab", "Summary of the lab record", "Prepared from the lab records", ">Lab, ", "data-bench"]) {
    assert(!notePage.includes(phrase), `${notePath} presents a playbook as a lab: ${phrase}`);
  }
  assert(
    (notePage.match(/href="https:\/\/(?:learn\.microsoft\.com|support\.apple\.com|www\.dell\.com)/g) || []).length >= 2,
    `${notePath} does not contain enough visible primary-source links.`
  );
  assert(
    (notePage.match(/<pre/g) || []).length === (slug === "enterprise-wifi-triage" ? 1 : 0),
    `${notePath} renders a reconstructed record as terminal output or has an unexpected command block.`
  );
  assert(notePage.includes('id="source-'), `${notePath} does not list its cited sources.`);
  assert(
    sitemap.includes(`https://garyvirk.com/${notePath}`),
    `sitemap.xml has no URL for ${notePath}.`
  );
}

for (const withheldSlug of ["intune-win32-deployment", "active-directory-recovery"]) {
  assert(
    !existsSync(join(distRoot, `work/${withheldSlug}.html`)),
    `Withheld lab route was built: ${withheldSlug}.`
  );
  assert(
    !sitemap.includes(`https://garyvirk.com/work/${withheldSlug}.html`),
    `Withheld lab route appears in the sitemap: ${withheldSlug}.`
  );
}

const inventoryPath = "work/network-inventory-drift.html";
const inventoryPage = read(inventoryPath);
assert(!inventoryPage.includes('name="robots" content="noindex, follow"'), "Published inventory route must be indexable.");
assert(inventoryPage.includes('id="evidence"'), "Published inventory route has no evidence section.");
assert(
  sitemap.includes(`https://garyvirk.com/${inventoryPath}`),
  "Published inventory route must appear in the sitemap."
);

assert(robots.includes("Sitemap: https://garyvirk.com/sitemap.xml"), "robots.txt has no sitemap.");
assert(sitemap.includes("https://garyvirk.com/resume.html"), "sitemap.xml has no resume URL.");
assert(sitemap.includes("https://garyvirk.com/work.html"), "sitemap.xml has no work index URL.");
assert(cname === "garyvirk.com", "CNAME must remain exactly garyvirk.com.");

if (existsSync(distRoot)) {
  const files = walk(distRoot);
  for (const file of files.filter((candidate) => /\.(?:pcap|pcapng)$/i.test(candidate))) {
    assert(
      false,
      `Build publishes a prohibited packet capture: ${file.slice(distRoot.length + 1)}.`
    );
  }
  const publicEvidenceText = files
    .filter(
      (file) =>
        file.includes("/work-assets/evidence/") &&
        /\.(?:json|md|txt|svg|dot|xml)$/i.test(file)
    )
    .map((file) => readFileSync(file, "utf8"))
    .join("\n")
    .toLowerCase();
  for (const phrase of [
    "independent review",
    "independently confirms",
    "byte-identical",
    "hash-bound",
    "fail-closed",
    "\"project_status\": \"building\"",
    "publication review pending",
    "does not approve publication",
    "\"private_artifacts_verified\""
  ]) {
    assert(
      !publicEvidenceText.includes(phrase),
      `Public evidence contains blocked wording: ${phrase}.`
    );
  }
  const totalBytes = files.reduce((total, file) => total + statSync(file).size, 0);
  const javascriptBytes = files
    .filter((file) => file.endsWith(".js"))
    .reduce((total, file) => total + statSync(file).size, 0);

  assert(totalBytes < 8_000_000, `Build is unexpectedly large: ${totalBytes} bytes.`);
  assert(javascriptBytes < 250_000, `JavaScript is unexpectedly large: ${javascriptBytes} bytes.`);

  const htmlFiles = files.filter((file) => file.endsWith(".html"));
  const combinedHtml = htmlFiles.map((file) => readFileSync(file, "utf8")).join("\n");
  for (const claim of claimRegister) {
    if (!["verified", "documented", "self-reported"].includes(claim.verification)) {
      assert(
        !combinedHtml.includes(claim.publicWording),
        `Public copy contains an unverified profile claim: ${claim.id}.`
      );
    }
  }
  for (const credential of credentials) {
    if (!["verified", "documented", "self-reported"].includes(credential.verification)) {
      assert(
        !combinedHtml.includes(credential.name),
        `Public copy contains an unverified credential: ${credential.name}.`
      );
    }
  }
  const forbiddenCopy = [
    "—",
    "[VERIFY]",
    "Systems work, with receipts",
    "Five controlled labs",
    "Validated result",
    "Published artifacts",
    "published artifacts",
    "Independent review",
    "independently reviewed",
    "byte-identical",
    "hash-bound",
    "fail-closed",
    "production-ready",
    "enterprise-grade",
    "robust",
    "seamless",
    "cutting-edge",
    "I help people get back to work.",
    "Move cursor",
    "Shown in:",
    "on purpose",
    "made-up",
    "How it was checked",
    "Result and limits",
    "not a lab result",
    "Shows how I",
    "I built the collector",
    "I wrote the policy intent",
    "I built the comparison tool",
    "I created the local certificate authority",
    "I built the isolated Samba service",
    "I built the isolated proxy",
    "I built the isolated SSH server"
  ];
  for (const phrase of forbiddenCopy) {
    assert(!combinedHtml.includes(phrase), `Public copy contains a blocked phrase: ${phrase}`);
  }

  // Motion is one pulse per drawing, and none for people who ask for less.
  assert(
    /prefers-reduced-motion: reduce\) \{\s*\* \{ transition: none !important; animation: none !important; \}\s*\.pulse \{ display: none; \}/.test(stylesheet),
    "Reduced motion must switch off every transition and pulse."
  );

  // Design consistency: one font family, one size scale, two weights, one header.
  const sizes = new Set([...stylesheet.matchAll(/font-size:\s*([^;}]+)/g)].map((match) => match[1].trim()));
  for (const size of sizes) {
    assert(
      // The pixel sizes are labels inside the drawings, which scale with them.
      /^var\(--size-[1-6]\)$/.test(size) || ["32px", "26px", "18px", "13px"].includes(size),
      `Stylesheet uses a font size outside the scale: ${size}.`
    );
  }
  for (const [, weight] of stylesheet.matchAll(/font-weight:\s*([^;}]+)/g)) {
    assert(["400", "500"].includes(weight.trim()), `Stylesheet uses a font weight outside the scale: ${weight}.`);
  }
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    const name = file.slice(distRoot.length + 1);
    assert(html.includes('<header class="top">'), `${name} does not use the shared header.`);
    assert(html.includes("data-menu") && html.includes('name="format-detection"') && html.includes('rel="apple-touch-icon"'), `${name} is missing its phone menu or iPhone settings.`);
    assert(!/r(?:é|&#233;|&eacute;)sum/i.test(html), `${name} spells resume with an accent.`);
  }

  const textFiles = files.filter((file) => /\.(html|js|css|xml|txt|json|svg)$/i.test(file));
  const combined = textFiles.map((file) => readFileSync(file, "utf8")).join("\n");
  assert(combined.includes("-webkit-text-size-adjust:100%"), "The build dropped the rule that stops iPhones enlarging text in landscape.");
  const privateTokens = [
    "20-elite-projects",
    "_reference/",
    "my info /",
    "LabOnly-User-47",
    "LabOnly-Audit-83",
    "BEGIN OPENSSH PRIVATE KEY",
    "ssh-ed25519 AAAA"
  ];
  for (const token of privateTokens) {
    assert(!combined.includes(token), `Private or internal token leaked into the build: ${token}`);
  }
  for (const [label, pattern] of [
    ["local macOS path", /\/Users\//],
    ["private Gmail address", /[A-Z0-9._%+-]+@gmail\.com/i],
    ["North American phone number", /\+1\d{10}\b/]
  ]) {
    assert(!pattern.test(combined), `${label} leaked into the build.`);
  }

  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    const references = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
    for (const reference of references) {
      if (
        reference.startsWith("#") ||
        reference.startsWith("mailto:") ||
        reference.startsWith("tel:") ||
        reference.startsWith("http://") ||
        reference.startsWith("https://")
      ) {
        continue;
      }
      const pathname = reference.split(/[?#]/, 1)[0];
      const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
      assert(
        existsSync(join(distRoot, relativePath)),
        `${file.slice(distRoot.length + 1)} has a broken local reference: ${reference}`
      );
    }
  }
}

if (errors.length) {
  console.error("Build validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Build validation passed.");

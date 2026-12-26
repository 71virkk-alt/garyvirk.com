export {};

// Fades are off until the first styled frame has been drawn. See html:not(.ready).
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("ready")));

const copyButton = document.querySelector<HTMLButtonElement>("[data-copy-email]");
const copyStatus = document.querySelector<HTMLElement>("[data-copy-status]");

copyButton?.addEventListener("click", async () => {
  const address = copyButton.dataset.copyEmail ?? "";
  let message = "Email address copied";
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    message = `Copy did not work. The address is ${address}`;
  }
  if (copyStatus) copyStatus.textContent = message;
});

document.querySelector<HTMLButtonElement>("[data-print]")?.addEventListener("click", () => window.print());

// A link to a collapsed record opens it first, in browsers that do not do this themselves.
document.querySelectorAll<HTMLAnchorElement>('a[href^="#evidence-"]').forEach((link) => {
  link.addEventListener("click", () => {
    const record = document.getElementById(link.hash.slice(1))?.closest("details");
    if (record) record.open = true;
  });
});

// The button that closes a list of records sits under the last one. Closing it
// from there would leave the reader further down the page, so bring it back.
document.querySelectorAll<HTMLDetailsElement>(".text details").forEach((list) => {
  list.addEventListener("toggle", () => {
    const button = list.querySelector("summary");
    if (!list.open && button && button.getBoundingClientRect().top < 0) button.scrollIntoView({ block: "center" });
  });
});

// Mark the section being read in the "On this page" list.
const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>(".toc a")];
const tocSections = tocLinks.flatMap((link) => document.getElementById(link.hash.slice(1)) ?? []);
if (tocSections.length) {
  const update = () => {
    const line = window.innerHeight * 0.35;
    const current = tocSections.filter((section) => section.getBoundingClientRect().top <= line).at(-1) ?? tocSections[0];
    tocLinks.forEach((link) => {
      if (link.hash === `#${current.id}`) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  let queued = false;
  window.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  }, { passive: true });
  update();
}

// Keep the chosen area in the address, so a filtered list can be shared.
const areaInputs = [...document.querySelectorAll<HTMLInputElement>('input[name="area"]')];
if (areaInputs.length) {
  const wanted = new URLSearchParams(location.search).get("area");
  const match = areaInputs.find((input) => input.id === `area-${wanted}`);
  if (match) match.checked = true;
  areaInputs.forEach((input) => {
    input.addEventListener("change", () => {
      const area = input.id.replace("area-", "");
      history.replaceState(null, "", area === "all" ? location.pathname : `?area=${area}`);
    });
  });
}

// On a lab page, the switch above the drawing and the step-by-step list agree.
const picker = document.querySelector("[data-state-picker]");
const phase = (name: string) => picker?.querySelector<HTMLInputElement>(`[data-phase="${name}"]`);
const drawing = {
  fault: document.querySelector<HTMLInputElement>("#drawing-fault"),
  fixed: document.querySelector<HTMLInputElement>("#drawing-fixed")
};
if (picker && drawing.fault && drawing.fixed) {
  drawing.fault.addEventListener("change", () => { const item = phase("fault"); if (item) item.checked = true; });
  drawing.fixed.addEventListener("change", () => { const item = phase("fixed") ?? phase("before"); if (item) item.checked = true; });
  picker.addEventListener("change", (event) => {
    const name = (event.target as HTMLInputElement).dataset.phase;
    const match = name === "fault" ? drawing.fault : name === "fixed" ? drawing.fixed : null;
    if (match) match.checked = true;
  });
}

// The phone menu closes after a choice, on Escape, and when leaving the page.
const menu = document.querySelector<HTMLDetailsElement>("[data-menu]");
if (menu) {
  const close = () => { menu.open = false; };
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    close();
    menu.querySelector("summary")?.focus();
  });
  window.addEventListener("pagehide", close);
  window.matchMedia("(min-width: 561px)").addEventListener("change", close);
}

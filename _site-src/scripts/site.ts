export {};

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

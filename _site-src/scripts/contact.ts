export {};

// The form posts normally without this script. With it, attachments are checked
// first, and an unreachable form service leaves the visitor with a ready email.
const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
const file = document.querySelector<HTMLInputElement>("[data-contact-file]");
const button = document.querySelector<HTMLButtonElement>("[data-contact-submit]");
const status = document.querySelector<HTMLElement>("[data-contact-status]");
const fallback = document.querySelector<HTMLAnchorElement>("[data-contact-fallback]");
const allowed = ["pdf", "doc", "docx", "txt", "png", "jpg", "jpeg"];

if (form && file && button && status && fallback) {
  const recipient = fallback.href;
  let pending = false;

  const checkFile = () => {
    const chosen = file.files?.[0];
    const extension = chosen?.name.toLowerCase().split(".").pop() ?? "";
    let problem = "";
    if (chosen && !allowed.includes(extension)) problem = "Choose a PDF, Word, TXT, PNG, or JPG file.";
    else if (chosen && chosen.size > 10 * 1024 * 1024) problem = "Choose a file smaller than 10 MB.";
    file.setCustomValidity(problem);
  };

  const reset = () => {
    pending = false;
    button.disabled = false;
    button.textContent = "Send message";
    status.textContent = "";
    fallback.hidden = true;
  };

  const serviceReachable = async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      await fetch(form.action, { method: "HEAD", mode: "no-cors", cache: "no-store", signal: controller.signal });
      return true;
    } catch {
      return false;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const offerEmail = () => {
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const body = [String(data.get("message") ?? "").trim(), "", name, String(data.get("email") ?? "").trim()].join("\n");
    fallback.href = `${recipient}?subject=${encodeURIComponent(`Portfolio message from ${name}`)}&body=${encodeURIComponent(body)}`;
    fallback.hidden = false;
    status.textContent = file.files?.length
      ? "The form could not be sent. Your message is ready to email instead. Attach your file again there."
      : "The form could not be sent. Your message is ready to email instead.";
  };

  file.addEventListener("change", checkFile);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending) return;
    checkFile();
    if (!form.reportValidity()) return;
    reset();
    pending = true;
    button.disabled = true;
    button.textContent = "Sending";
    if (await serviceReachable()) {
      form.submit();
      return;
    }
    reset();
    offerEmail();
  });
  window.addEventListener("pageshow", reset);
}

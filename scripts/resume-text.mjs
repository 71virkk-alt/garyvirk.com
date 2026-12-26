import { createHash } from "node:crypto";

/** A fingerprint of the words on the resume page, used to spot an outdated PDF. */
export function resumeFingerprint(html) {
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
  const words = main
    .replace(/<div class="row"[\s\S]*?<\/div>/, "")
    .replace(/<svg[\s\S]*?<\/svg>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return createHash("sha256").update(words).digest("hex");
}

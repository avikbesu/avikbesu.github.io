// Small text helpers shared by the site and PDF renderers.

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ESC[c]);

/**
 * Escape text and turn **emphasis** into <strong> ("html") or drop the markers ("plain").
 * Unbalanced markers are rejected so a typo can't swallow the rest of a bullet.
 */
export function inline(text, mode = "html") {
  const parts = String(text).split("**");
  if (parts.length % 2 === 0) throw new Error(`Unbalanced ** in: "${text}"`);
  return parts
    .map((part, i) => (i % 2 === 1 && mode === "html" ? `<strong>${esc(part)}</strong>` : esc(part)))
    .join("");
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2024-12" -> { label: "Dec 2024", iso: "2024-12" };  "present" -> { label: "Present" } */
export function month(value) {
  if (String(value).toLowerCase() === "present") return { label: "Present", iso: null };
  const m = /^(\d{4})-(\d{2})$/.exec(String(value));
  if (!m || +m[2] < 1 || +m[2] > 12) throw new Error(`Bad date "${value}" (use YYYY-MM or "present")`);
  return { label: `${MONTHS[+m[2] - 1]} ${m[1]}`, iso: String(value) };
}

/** Skill levels on the "What I build" cards: visible label + number of filled dots (out of 3). */
export const LEVELS = {
  expert: { label: "Expert", dots: 3 },
  advanced: { label: "Advanced", dots: 2 },
  proficient: { label: "Proficient", dots: 1 },
};

/** Bare-domain or URL -> absolute https URL. */
// Bare "host/path" values become https URLs; LinkedIn is normalised to its canonical www host.
export const url = (value) => {
  const full = /^https?:\/\//.test(value) ? value : `https://${value}`;
  return full.replace(/^https:\/\/linkedin\.com\//, "https://www.linkedin.com/");
};

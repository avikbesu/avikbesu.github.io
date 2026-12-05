import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { LEVELS, month } from "./text.mjs";

export const TARGETS = ["site", "pdf"];

/** A value can be a plain string or { site, pdf }. Returns undefined when this target has none. */
export function pick(value, target) {
  if (value && typeof value === "object" && !Array.isArray(value)) return value[target];
  return value;
}

/** Items can be strings or objects with `only: site|pdf`; return the visible ones, normalised. */
export function visible(items, target, key = "text") {
  return (items ?? [])
    .map((item) => (typeof item === "string" ? { [key]: item } : item))
    .filter((item) => !item.only || item.only === target);
}

export function load(root) {
  const file = path.join(root, "resume.yaml");
  const data = yaml.load(fs.readFileSync(file, "utf8"));
  validate(data, root);
  return data;
}

function validate(d, root) {
  const errors = [];
  const need = (cond, msg) => cond || errors.push(msg);
  const str = (v) => typeof v === "string" && v.trim() !== "";

  need(d && typeof d === "object", "resume.yaml is empty or not a mapping");
  if (errors.length) fail(errors);

  for (const k of ["name", "initials", "headline", "email", "linkedin", "github"]) {
    need(str(d.person?.[k]), `person.${k} is required`);
  }
  for (const k of ["role", "org"]) need(str(d.person?.badge?.[k]), `person.badge.${k} is required`);
  need(str(d.site?.url) && /^https:\/\/.+\/$/.test(d.site.url), "site.url must be an https URL ending in /");
  need(str(d.resume?.filename) && d.resume.filename.endsWith(".pdf"), "resume.filename must end in .pdf");
  need(Array.isArray(d.summary) && d.summary.length > 0, "summary must be a non-empty list");

  const sprite = fs.readFileSync(path.join(root, "assets/icons/sprite.svg"), "utf8");
  (d.highlights ?? []).forEach((h, i) => {
    need(str(h.value) && str(h.label), `highlights[${i}] needs both value and label`);
  });

  (d.focus ?? []).forEach((f, i) => {
    need(sprite.includes(`id="icon-${f.icon}"`), `focus[${i}].icon "${f.icon}" is not in assets/icons/sprite.svg`);
    (f.skills ?? []).forEach((s, j) => {
      need(str(s.name), `focus[${i}].skills[${j}].name is required`);
      need(s.level in LEVELS, `focus[${i}].skills[${j}] ("${s.name}") has level "${s.level}"; use ${Object.keys(LEVELS).join(" | ")}`);
    });
  });

  const filterIds = new Set((d.skill_filters ?? []).map((f) => f.id));
  (d.skills ?? []).forEach((g, i) => {
    need(str(g.title), `skills[${i}].title is required`);
    need(filterIds.has(g.filter), `skills[${i}] ("${g.title}") uses unknown filter "${g.filter}"`);
    need(Array.isArray(g.items) && g.items.length > 0, `skills[${i}].items must be a non-empty list`);
  });

  (d.experience ?? []).forEach((job, i) => {
    const at = `experience[${i}]`;
    for (const t of TARGETS) {
      need(str(pick(job.role, t)), `${at}.role has no ${t} value`);
      need(str(pick(job.org, t)), `${at}.org has no ${t} value`);
    }
    need(Array.isArray(job.bullets) && job.bullets.length > 0, `${at}.bullets must be a non-empty list`);
    try {
      month(job.start);
      month(job.end);
    } catch (e) {
      errors.push(`${at}: ${e.message}`);
    }
  });
  need((d.experience ?? []).length > 0, "experience must not be empty");

  (d.projects ?? []).forEach((p, i) => {
    for (const k of ["type", "badge", "title", "text"]) need(str(p[k]), `projects[${i}].${k} is required`);
  });

  const known = new Set(["site", "person", "resume", "forbidden_terms", "summary", "highlights", "sections", "focus",
    "experience", "skill_filters", "skills", "projects", "certifications", "education"]);
  for (const k of Object.keys(d)) need(known.has(k), `unknown top-level key "${k}" (typo?)`);

  if (errors.length) fail(errors);
}

function fail(errors) {
  throw new Error(`resume.yaml is invalid:\n  - ${errors.join("\n  - ")}`);
}

/** Throws if any forbidden term appears in `text` (labelled for the error message). */
export function checkForbidden(terms, label, text) {
  const hits = [];
  for (const term of terms ?? []) {
    const wordLike = /^[\w ]+$/.test(term);
    const re = new RegExp(wordLike ? `\\b${term.replace(/ /g, "\\s+")}\\b` : term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (re.test(text)) hits.push(term);
  }
  if (hits.length) throw new Error(`Forbidden term(s) in ${label}: ${hits.join(", ")} — remove them from resume.yaml`);
}

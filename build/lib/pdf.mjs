import { esc, inline, month, url } from "./text.mjs";
import { pick, visible } from "./load.mjs";

const range = (job) => {
  const end = month(job.end);
  return `${month(job.start).label} – ${end.label}`;
};

const CSS = `
  @font-face { font-family: "Inter"; src: url("../assets/fonts/inter-latin-wght-normal.woff2") format("woff2"); font-weight: 100 900; }
  @page { size: A4; margin: 13mm 15mm 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Inter", Arial, sans-serif; font-size: 8.9pt; line-height: 1.4; color: #111; }
  a { color: inherit; text-decoration: none; }
  header { text-align: center; margin-bottom: 3.5mm; }
  h1 { margin: 0; font-size: 20pt; letter-spacing: 0.06em; font-weight: 800; text-transform: uppercase; }
  .role { margin-top: 1mm; font-size: 9.6pt; font-weight: 600; }
  .contact { margin-top: 1mm; font-size: 8.4pt; color: #333; }
  h2 { margin: 4mm 0 1.6mm; padding-bottom: 0.8mm; border-bottom: 0.6pt solid #222; font-size: 9.6pt; letter-spacing: 0.07em; text-transform: uppercase; font-weight: 750; break-after: avoid; }
  p { margin: 0; }
  .skills { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9mm 8mm; }
  .skills p b { font-weight: 650; }
  .job { margin-top: 2.6mm; break-inside: avoid-page; }
  .job:first-of-type { margin-top: 0; }
  .job h3 { margin: 0; font-size: 9.2pt; font-weight: 700; display: flex; justify-content: space-between; gap: 6mm; }
  .job h3 span.when { font-weight: 600; white-space: nowrap; }
  ul { margin: 0.6mm 0 0; padding-left: 4.2mm; }
  li { margin-bottom: 0.7mm; padding-left: 0.5mm; }
  .tech { margin-top: 0.8mm; font-size: 8.2pt; color: #333; }
  .tech b { font-weight: 650; }
`;

const plain = (t) => inline(t, "plain");

/** Standalone HTML for the résumé PDF (rendered by Chromium). */
export function renderResumeHtml(d) {
  const { person: p } = d;
  const summary = visible(d.summary, "pdf").map((s) => plain(s.text)).join(" ");

  const jobs = d.experience
    .map((job) => {
      const bullets = visible(job.bullets, "pdf");
      const tech = visible(job.tech, "pdf", "name").map((t) => t.name);
      return `<div class="job">
  <h3><span>${esc(pick(job.role, "pdf"))} | ${esc(pick(job.org, "pdf"))}</span><span class="when">${range(job)}</span></h3>
  <ul>
${bullets.map((b) => `    <li>${plain(b.text)}</li>`).join("\n")}
  </ul>${tech.length ? `\n  <div class="tech"><b>Tech:</b> ${tech.map(esc).join(", ")}</div>` : ""}
</div>`;
    })
    .join("\n\n");

  const certs = d.certifications.map((c) => `${esc(c.name)}${c.year ? ` (${c.year})` : ""}`).join(" | ");
  const edu = d.education.map((e) => `${esc(e.degree)} | ${esc(e.school)} | ${e.start} – ${e.end}`).join("<br>");

  return `<!doctype html>
<html lang="${esc(d.site.language ?? "en")}">
<head>
<meta charset="utf-8">
<title>${esc(p.name)} — Résumé</title>
<style>${CSS}</style>
</head>
<body>
<header>
  <h1>${esc(p.name)}</h1>
  <div class="role">${esc([p.headline, ...p.keywords].join(" | "))}</div>
  <div class="contact"><a href="mailto:${esc(p.email)}">${esc(p.email)}</a> | ${p.phone ? `<a href="tel:${esc(p.phone.replace(/[^+\d]/g, ""))}">${esc(p.phone)}</a> | ` : ""}<a href="${esc(url(p.linkedin))}">${esc(p.linkedin)}</a></div>
</header>

<h2>Professional Summary</h2>
<p>${summary}</p>

<h2>Core Technical Skills</h2>
<div class="skills">
${d.skills.map((g) => `  <p><b>${esc(g.title)}:</b> ${g.items.map(esc).join(", ")}</p>`).join("\n")}
</div>

<h2>Professional Experience</h2>

${jobs}

<h2>Certifications</h2>
<p>${certs}</p>

<h2>Education</h2>
<p>${edu}</p>
</body>
</html>
`;
}

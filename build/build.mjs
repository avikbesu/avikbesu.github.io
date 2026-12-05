#!/usr/bin/env node
/**
 * Builds the whole site into ../dist from ../resume.yaml:
 *   index.html, 404.html, sitemap.xml, robots.txt, favicon.svg      (plain text generation)
 *   assets/resume/<name>.pdf, assets/img/og-image.png, apple-touch-icon.png   (rendered by Chromium)
 * plus the hand-written static files (css/, js/, fonts, icon sprite).
 *
 * Usage:  node build.mjs               full build (needs Chromium: `npx playwright install chromium`)
 *         node build.mjs --no-render   skip PDF + images (fast preview of the HTML only)
 *         node build.mjs --validate    parse + validate resume.yaml and dry-run every generator; writes nothing
 *         node build.mjs --pdf-only    render only the PDF into <repo>/assets/resume/ (used by CI to commit it)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { checkForbidden, load } from "./lib/load.mjs";
import { renderIconHtml, renderOgHtml } from "./lib/images.mjs";
import { renderResumeHtml } from "./lib/pdf.mjs";
import { render404, renderFavicon, renderRobots, renderSite, renderSitemap } from "./lib/site.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const noRender = process.argv.includes("--no-render");
const validateOnly = process.argv.includes("--validate");
const pdfOnly = process.argv.includes("--pdf-only");

/** Expose a value to later workflow steps/jobs (no-op outside GitHub Actions). */
const setOutput = (key, value) => {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
};

/** Chromium stamps every PDF with creation/modification dates and a random id; ignore them when comparing. */
const normalizePdf = (buf) =>
  buf
    .toString("latin1")
    .replace(/\/(CreationDate|ModDate)\s*\([^)]*\)/g, "")
    .replace(/\/ID\s*\[[^\]]*\]/g, "");

const write = (rel, content) => {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
};

const ver = (rel) => {
  const file = path.join(DIST, rel);
  return fs.existsSync(file)
    ? crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 8)
    : "dev";
};

const types = { ".html": "text/html", ".woff2": "font/woff2" };
function serveDist() {
  const server = http.createServer((req, res) => {
    const file = path.join(DIST, decodeURIComponent(req.url.split("?")[0]));
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

async function render(d, resumeHtml, { images = true } = {}) {
  const { chromium } = await import("playwright");
  const server = await serveDist();
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    write("__tmp/resume.html", resumeHtml);
    if (images) {
      write("__tmp/og.html", renderOgHtml(d));
      write("__tmp/icon.html", renderIconHtml(d));
    }

    // Résumé PDF
    const pdfPage = await browser.newPage();
    await pdfPage.goto(`${base}/__tmp/resume.html`, { waitUntil: "networkidle" });
    await pdfPage.evaluate(() => document.fonts.ready);
    const pdfFile = path.join(DIST, "assets/resume", d.resume.filename);
    fs.mkdirSync(path.dirname(pdfFile), { recursive: true });
    await pdfPage.pdf({ path: pdfFile, preferCSSPageSize: true, printBackground: true });
    const pages = (fs.readFileSync(pdfFile, "latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    console.log(`  résumé PDF: ${pages} page(s), ${(fs.statSync(pdfFile).size / 1024).toFixed(0)} KB`);
    if (d.resume.max_pages && pages > d.resume.max_pages) {
      throw new Error(`Résumé PDF is ${pages} pages; resume.max_pages is ${d.resume.max_pages}. Trim resume.yaml.`);
    }
    setOutput("pdf_info", `${pages} page${pages === 1 ? "" : "s"} · ${(fs.statSync(pdfFile).size / 1024).toFixed(0)} KB`);
    if (!images) return;

    // Social-share image
    const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await og.goto(`${base}/__tmp/og.html`, { waitUntil: "networkidle" });
    await og.evaluate(() => document.fonts.ready);
    write("assets/img/og-image.png", await og.screenshot());

    // Touch icon
    const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
    await icon.goto(`${base}/__tmp/icon.html`, { waitUntil: "networkidle" });
    write("apple-touch-icon.png", await icon.screenshot());
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(path.join(DIST, "__tmp"), { recursive: true, force: true });
  }
}

/** Guard rails: nothing on the forbidden list may reach a published file. */
function guard(d, index, notFound, resumeHtml) {
  // The phone number is allowed in the PDF only, never on the public website.
  const phone = d.person.phone ? [d.person.phone, d.person.phone.replace(/\D/g, "").slice(-10)] : [];
  for (const [label, text] of [["index.html", index], ["404.html", notFound]]) {
    checkForbidden([...d.forbidden_terms, ...phone], label, text);
  }
  checkForbidden(d.forbidden_terms, "résumé PDF", resumeHtml);
}

/** Step 1 of the pipeline: parse + validate resume.yaml and dry-run every generator. Writes nothing. */
function validate(d) {
  console.log("✔ resume.yaml parsed and its structure validated");
  const guardrails = renderAll(d);
  console.log("✔ website HTML and résumé HTML generated");
  guard(d, ...guardrails);
  console.log(`✔ forbidden-term guard passed (${d.forbidden_terms.length} terms)`);
  const bullets = d.experience.reduce((n, job) => n + job.bullets.length, 0);
  const report = [
    `${d.experience.length} roles`,
    `${bullets} bullets`,
    `${d.skills.length} skill groups`,
    `${d.projects.length} projects`,
    `${d.certifications.length} certifications`,
  ].join(" · ");
  console.log(`  ${report}`);
  setOutput("report", report);
}

function renderAll(d) {
  const resumeHtml = renderResumeHtml(d);
  return [renderSite(d, ver), render404(d, ver), resumeHtml];
}

async function main() {
  const d = load(ROOT);
  if (validateOnly) return validate(d);
  console.log(`Building ${d.person.name}'s site from resume.yaml${noRender ? " (no render)" : ""}${pdfOnly ? " (PDF only)" : ""}`);

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // Hand-written static files
  for (const dir of ["css", "js", "assets/fonts", "assets/icons"]) {
    fs.cpSync(path.join(ROOT, dir), path.join(DIST, dir), { recursive: true });
  }
  write(".nojekyll", "");

  // Generated text files (favicon first: pages reference its content hash)
  write("favicon.svg", renderFavicon(d));
  write("sitemap.xml", renderSitemap(d));
  write("robots.txt", renderRobots(d));

  const resumeHtml = renderResumeHtml(d);
  checkForbidden(d.forbidden_terms, "résumé PDF", resumeHtml);

  if (pdfOnly) {
    await render(d, resumeHtml, { images: false });
    const built = path.join(DIST, "assets/resume", d.resume.filename);
    const target = path.join(ROOT, "assets/resume", d.resume.filename);
    const unchanged = fs.existsSync(target) && normalizePdf(fs.readFileSync(target)) === normalizePdf(fs.readFileSync(built));
    if (!unchanged) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(built, target);
    }
    console.log(unchanged ? "  assets/resume PDF already up to date" : "  assets/resume PDF updated");
    setOutput("pdf_changed", String(!unchanged));
    return;
  }

  if (!noRender) {
    await render(d, resumeHtml);
  } else if (fs.existsSync(path.join(ROOT, "assets/resume"))) {
    // No Chromium in this mode: reuse the committed PDF so the "Download résumé" link works in a local preview.
    fs.cpSync(path.join(ROOT, "assets/resume"), path.join(DIST, "assets/resume"), { recursive: true });
  }

  const index = renderSite(d, ver);
  const notFound = render404(d, ver);
  guard(d, index, notFound, resumeHtml);

  write("index.html", index);
  write("404.html", notFound);

  const files = fs.readdirSync(DIST, { recursive: true }).filter((f) => fs.statSync(path.join(DIST, f)).isFile());
  console.log(`Done: ${files.length} files in dist/`);
}

main().catch((err) => {
  console.error(`\nBuild failed: ${err.message}`);
  // Shown as an annotation on the workflow run (and read back by the summary job).
  if (process.env.GITHUB_ACTIONS) {
    const msg = err.message.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
    console.log(`::error title=Build failed::${msg}`);
  }
  process.exit(1);
});

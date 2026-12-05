import crypto from "node:crypto";
import { esc, inline, LEVELS, month, url } from "./text.mjs";
import { pick, visible } from "./load.mjs";

// Runs before first paint: sets the theme without a flash and flags that JS is available.
// The CSP hash is computed from this exact string, so edit it freely — it stays in sync.
export const THEME_SCRIPT = `
    (function () {
      var root = document.documentElement;
      root.classList.add("js");
      try {
        var saved = localStorage.getItem("theme");
        var theme = saved === "light" || saved === "dark"
          ? saved
          : (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
        root.dataset.theme = theme;
      } catch (e) {}
    })();
  `;

/** Commit this page was built from (set by GitHub Actions); lets the live-site check prove the new version is deployed. */
const BUILD_ID = (process.env.GITHUB_SHA ?? "local").slice(0, 7);

const sha256 = (text) => crypto.createHash("sha256").update(text).digest("base64");

const CSP = (scriptHash) =>
  `default-src 'self'; script-src 'self' 'sha256-${scriptHash}'; style-src 'self'; img-src 'self' data:; ` +
  `font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`;

const icon = (id, cls = "icon") =>
  `<svg class="${cls}" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-${id}"></use></svg>`;

const NEW_TAB = `<span class="sr-only"> (opens in new tab)</span>`;
const external = (href, label, iconId) =>
  `<a class="link-inline" href="${esc(url(href))}" target="_blank" rel="noopener noreferrer">
              ${icon(iconId)}
              ${esc(label)}${NEW_TAB}
            </a>`;

const tags = (items, cls = "tags", attrs = "") =>
  `<ul class="${cls}"${attrs}>${items.map((t) => `<li class="tag">${esc(t)}</li>`).join("")}</ul>`;

/** Skill list with a level meter per row; the level is also spelled out, so it never relies on the dots alone. */
function skillLevels(skills = []) {
  if (!skills.length) return "";
  const rows = skills
    .map((s) => {
      const { label, dots } = LEVELS[s.level];
      const meter = Array.from({ length: 3 }, (_, i) => `<i${i < dots ? ' class="is-on"' : ""}></i>`).join("");
      return `<li class="skill-level"><span class="skill-level__name">${esc(s.name)}</span><span class="skill-level__label">${label}</span><span class="skill-level__meter" aria-hidden="true">${meter}</span></li>`;
    })
    .join("\n              ");
  return `<ul class="skill-levels" aria-label="Skills and depth of use">
              ${rows}
            </ul>`;
}

/** Optional hero metrics: nothing is rendered while `highlights` is empty or missing in resume.yaml. */
function renderMetrics(highlights = []) {
  if (!highlights.length) return "";
  const items = highlights
    .map(
      (h) => `<li class="metric">
              <p class="metric__value">${esc(h.value)}</p>
              <p class="metric__label">${esc(h.label)}</p>
            </li>`
    )
    .join("\n            ");
  return `          <ul class="metrics" aria-label="Highlights">
            ${items}
          </ul>`;
}

function sectionHeader(s, id) {
  return `<header class="section__header">
          <span class="section__eyebrow">${esc(s.eyebrow)}</span>
          <h2 id="${id}-title" class="section__title">${esc(s.title)}</h2>${
            s.subtitle ? `\n          <p class="section__subtitle">${esc(s.subtitle)}</p>` : ""
          }
        </header>`;
}

function period(job) {
  const start = month(job.start);
  const end = month(job.end);
  const startHtml = `<time datetime="${start.iso}">${start.label}</time>`;
  const endHtml = end.iso ? `<time datetime="${end.iso}">${end.label}</time>` : end.label;
  return `${startHtml} &ndash; ${endHtml}`;
}

function renderJob(job) {
  const bullets = visible(job.bullets, "site");
  const tech = visible(job.tech, "site", "name").map((t) => t.name);
  return `<li class="timeline__item" data-reveal>
            <article class="card">
              <header class="timeline__header">
                <div>
                  <h3 class="timeline__role">${esc(pick(job.role, "site"))}</h3>
                  <p class="timeline__org">${esc(pick(job.org, "site"))}</p>
                </div>
                <p class="timeline__period">${period(job)}</p>
              </header>
              <ul class="bullets">
                ${bullets.map((b) => `<li>${inline(b.text)}</li>`).join("\n                ")}
              </ul>${tech.length ? `\n              ${tags(tech, "tags timeline__tech", ' aria-label="Technologies"')}` : ""}
            </article>
          </li>`;
}

function renderSkills(d) {
  const filters = [{ id: "all", label: "All" }, ...d.skill_filters];
  return `<div class="filter js-only" role="group" aria-label="Filter skills by category">
          ${filters
            .map((f) => `<button class="filter__btn" type="button" data-filter="${esc(f.id)}" aria-pressed="${f.id === "all"}">${esc(f.label)}</button>`)
            .join("\n          ")}
        </div>
        <p id="filter-status" class="sr-only" aria-live="polite"></p>

        <div class="grid">
          ${d.skills
            .map(
              (g) => `<article class="card" data-category="${esc(g.filter)}" data-reveal>
            <h3 class="card__title">${esc(g.title)}</h3>
            ${tags(g.items)}
          </article>`
            )
            .join("\n          ")}
        </div>`;
}

function renderProject(p) {
  return `<article class="card" data-reveal>
            <div class="card__top">
              <span class="type-tag">${esc(p.type)}</span>
              <span class="badge">${esc(p.badge)}</span>
            </div>
            <h3 class="card__title">${esc(p.title)}</h3>
            <p class="card__text">${esc(p.text)}</p>${
              p.tags?.length ? `\n            <div class="card__footer">${tags(p.tags)}</div>` : ""
            }
          </article>`;
}

/** One tracker for certifications and education, newest first; undated entries go last. */
function renderCredentials(d) {
  const items = [
    ...d.certifications.map((c) => ({ type: "Certification", title: c.name, meta: c.issuer ?? "", year: c.year })),
    ...d.education.map((e) => ({
      type: "Education",
      title: e.degree,
      meta: `${e.school} · ${e.start} – ${e.end}`,
      year: e.end,
    })),
  ].sort((x, y) => (y.year ?? -1) - (x.year ?? -1));

  const rows = items
    .map(
      (i) => `<li class="tracker__item">
            ${
              i.year
                ? `<time class="tracker__year" datetime="${i.year}">${i.year}</time>`
                : `<span class="tracker__year"><span aria-hidden="true">&mdash;</span><span class="sr-only">Year not stated</span></span>`
            }
            <div class="tracker__body">
              <h3 class="tracker__title">${esc(i.title)}</h3>${i.meta ? `\n              <p class="tracker__meta">${esc(i.meta)}</p>` : ""}
            </div>
            <span class="badge${i.type === "Education" ? " badge--muted" : ""}">${i.type}</span>
          </li>`
    )
    .join("\n          ");
  return `<ol class="tracker" data-reveal aria-label="Certifications and education, newest first">
          ${rows}
        </ol>`;
}

/**
 * @param d     validated resume.yaml
 * @param ver   (relativePath) => cache-busting version string for that file
 */
export function renderSite(d, ver) {
  const { person: p, site, sections: s } = d;
  const title = `${p.name} — ${p.headline}`;
  const hash = sha256(THEME_SCRIPT);
  const pdfPath = `assets/resume/${d.resume.filename}`;
  const summary = visible(d.summary, "site");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: p.name,
    jobTitle: p.headline,
    url: site.url,
    knowsAbout: p.knows_about,
    sameAs: [url(p.github), url(p.linkedin)],
  };

  return `<!doctype html>
<!-- GENERATED from resume.yaml by build/build.mjs — do not edit; edit resume.yaml or the templates in build/lib. Build: ${BUILD_ID} -->
<html lang="${esc(site.language ?? "en")}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(site.description)}">
  <link rel="canonical" href="${esc(site.url)}">

  <!-- Content Security Policy (GitHub Pages cannot set headers). The sha256 covers the inline theme script below. -->
  <meta http-equiv="Content-Security-Policy" content="${CSP(hash)}">

  <!-- Social sharing -->
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(p.name)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(site.share_description)}">
  <meta property="og:url" content="${esc(site.url)}">
  <meta property="og:image" content="${esc(site.url)}assets/img/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(title)}">
  <meta name="twitter:card" content="summary_large_image">

  <meta name="theme-color" content="#090d16" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="#f8fafc" media="(prefers-color-scheme: light)">
  <link rel="icon" href="/favicon.svg?v=${ver("favicon.svg")}" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${ver("apple-touch-icon.png")}">

  <script>${THEME_SCRIPT}</script>

  <link rel="preload" href="assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="css/tokens.css?v=${ver("css/tokens.css")}">
  <link rel="stylesheet" href="css/base.css?v=${ver("css/base.css")}">
  <link rel="stylesheet" href="css/layout.css?v=${ver("css/layout.css")}">
  <link rel="stylesheet" href="css/components.css?v=${ver("css/components.css")}">
  <link rel="stylesheet" href="css/print.css?v=${ver("css/print.css")}" media="print">
  <script src="js/main.js?v=${ver("js/main.js")}" type="module"></script>

  <script type="application/ld+json">
  ${JSON.stringify(jsonLd, null, 2).replace(/</g, "\\u003c")}
  </script>
</head>
<body id="top">
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <header class="site-header">
    <nav class="nav" aria-label="Main">
      <div class="nav__inner">
        <a class="nav__brand" href="#top" aria-label="${esc(p.name)} — back to top">
          <span class="nav__brand-code" aria-hidden="true">&lt;</span>${esc(p.initials)}<span class="nav__brand-code" aria-hidden="true">/&gt;</span>
        </a>

        <ul id="nav-links" class="nav__links">
          <li><a class="nav__link" href="#about">About</a></li>
          <li><a class="nav__link" href="#experience">Experience</a></li>
          <li><a class="nav__link" href="#skills">Skills</a></li>
          <li><a class="nav__link" href="#projects">Projects</a></li>
          <li><a class="nav__link" href="#credentials">Credentials</a></li>
          <li><a class="nav__link" href="#contact">Contact</a></li>
        </ul>

        <div class="nav__actions">
          <button class="icon-btn theme-toggle js-only" type="button" aria-label="Switch to light theme" title="Switch to light theme">
            ${icon("sun", "icon icon--sun")}
            ${icon("moon", "icon icon--moon")}
          </button>
          <button id="nav-toggle" class="icon-btn nav__toggle js-only" type="button" aria-expanded="false" aria-controls="nav-links" aria-label="Open menu">
            ${icon("menu", "icon icon--menu")}
            ${icon("close", "icon icon--close")}
          </button>
        </div>
      </div>
    </nav>
  </header>

  <main id="main-content">

    <!-- Hero -->
    <section id="about" class="hero" aria-labelledby="hero-name">
      <div class="container">
        <div class="hero__inner">
          <p class="hero__badge">
            <span class="hero__badge-dot" aria-hidden="true"></span>
            <span>${esc(p.badge.role)}</span>
            <span aria-hidden="true">&bull;</span>
            <strong>${esc(p.badge.org)}</strong>
          </p>
          <h1 id="hero-name" class="hero__name">${esc(p.name)}</h1>
          <p class="hero__title">${esc(p.headline)}</p>

          <p class="hero__bio">
            ${summary.map((para) => inline(para.text)).join(" ")}
          </p>

          <div class="hero__cta">
            <a class="btn btn--primary" href="${esc(pdfPath)}" download>
              ${icon("download")}
              Download r&eacute;sum&eacute; PDF
            </a>
            <a class="btn btn--secondary" href="#experience">
              Explore experience
              ${icon("chevron-down")}
            </a>
            <a class="btn btn--secondary" href="${esc(url(p.linkedin))}" target="_blank" rel="noopener noreferrer">
              ${icon("linkedin")}
              Connect on LinkedIn${NEW_TAB}
            </a>
          </div>

          <div class="hero__links">
            ${external(p.linkedin, p.linkedin, "linkedin")}
            <span class="hero__links-sep" aria-hidden="true"></span>
            ${external(p.github, p.github, "github")}
          </div>

${renderMetrics(d.highlights)}
        </div>
      </div>
    </section>

    <!-- Focus areas -->
    <section class="section section--alt" aria-labelledby="focus-title">
      <div class="container">
        ${sectionHeader(s.focus, "focus")}

        <div class="grid grid--focus">
          ${d.focus
            .map(
              (f) => `<article class="card" data-reveal>
            <div class="card__icon" aria-hidden="true">${icon(f.icon, "icon icon--lg")}</div>
            <h3 class="card__title">${esc(f.title)}</h3>
            <p class="card__text">${esc(f.text)}</p>
            ${skillLevels(f.skills)}
          </article>`
            )
            .join("\n          ")}
        </div>
      </div>
    </section>

    <!-- Experience -->
    <section id="experience" class="section" aria-labelledby="experience-title">
      <div class="container">
        ${sectionHeader(s.experience, "experience")}

        <ol class="timeline">
          ${d.experience.map(renderJob).join("\n\n          ")}
        </ol>
      </div>
    </section>

    <!-- Skills -->
    <section id="skills" class="section section--alt" aria-labelledby="skills-title">
      <div class="container">
        ${sectionHeader(s.skills, "skills")}

        ${renderSkills(d)}
      </div>
    </section>

    <!-- Projects -->
    <section id="projects" class="section" aria-labelledby="projects-title">
      <div class="container">
        ${sectionHeader(s.projects, "projects")}

        <div class="grid grid--wide">
          ${d.projects.map(renderProject).join("\n\n          ")}
        </div>
      </div>
    </section>

    <!-- Credentials -->
    <section id="credentials" class="section section--alt" aria-labelledby="credentials-title">
      <div class="container">
        ${sectionHeader(s.credentials, "credentials")}

        ${renderCredentials(d)}
      </div>
    </section>

    <!-- Contact -->
    <section id="contact" class="section" aria-labelledby="contact-title">
      <div class="container">
        ${sectionHeader(s.contact, "contact")}

        <ul class="contact-grid">
          <li class="card contact-card" data-reveal>
            <div class="card__icon" aria-hidden="true">${icon("mail", "icon icon--lg")}</div>
            <div class="contact-card__body">
              <h3 class="contact-card__label"><a class="contact-card__link" href="mailto:${esc(p.email)}">Email</a></h3>
              <p class="contact-card__value">${esc(p.email)}</p>
            </div>
            <button class="icon-btn contact-card__action js-only" type="button" data-copy="${esc(p.email)}" aria-label="Copy email address">
              ${icon("copy")}
            </button>
          </li>
          <li class="card contact-card" data-reveal>
            <div class="card__icon" aria-hidden="true">${icon("linkedin", "icon icon--lg")}</div>
            <div class="contact-card__body">
              <h3 class="contact-card__label"><a class="contact-card__link" href="${esc(url(p.linkedin))}" target="_blank" rel="noopener noreferrer">LinkedIn${NEW_TAB}</a></h3>
              <p class="contact-card__value">${esc(p.linkedin)}</p>
            </div>
            <span class="contact-card__go" aria-hidden="true">${icon("arrow-right")}</span>
          </li>
          <li class="card contact-card" data-reveal>
            <div class="card__icon" aria-hidden="true">${icon("github", "icon icon--lg")}</div>
            <div class="contact-card__body">
              <h3 class="contact-card__label"><a class="contact-card__link" href="${esc(url(p.github))}" target="_blank" rel="noopener noreferrer">GitHub${NEW_TAB}</a></h3>
              <p class="contact-card__value">${esc(p.github)}</p>
            </div>
            <span class="contact-card__go" aria-hidden="true">${icon("arrow-right")}</span>
          </li>
        </ul>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container site-footer__inner">
      <p>&copy; ${new Date().getFullYear()} ${esc(p.name)}</p>
      <div class="site-footer__links">
        <a class="link-inline" href="#top">
          ${icon("arrow-up")}
          Back to top
        </a>
      </div>
    </div>
  </footer>

  <div id="toast" class="toast js-only" role="status" aria-live="polite"></div>
</body>
</html>
`;
}

export function render404(d, ver) {
  const { person: p } = d;
  const hash = sha256(THEME_SCRIPT);
  const css = ["tokens", "base", "layout", "components"]
    .map((n) => `  <link rel="stylesheet" href="/css/${n}.css?v=${ver(`css/${n}.css`)}">`)
    .join("\n");
  return `<!doctype html>
<!-- GENERATED from resume.yaml by build/build.mjs — do not edit. -->
<html lang="${esc(d.site.language ?? "en")}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found — ${esc(p.name)}</title>
  <meta name="robots" content="noindex">
  <meta http-equiv="Content-Security-Policy" content="${CSP(hash)}">
  <meta name="theme-color" content="#090d16" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="#f8fafc" media="(prefers-color-scheme: light)">
  <link rel="icon" href="/favicon.svg?v=${ver("favicon.svg")}" type="image/svg+xml">
  <script>${THEME_SCRIPT}</script>
  <!-- Root-absolute URLs: a 404 page can be served from any path -->
${css}
</head>
<body>
  <main id="main-content" class="section">
    <div class="container">
      <header class="section__header">
        <span class="section__eyebrow">Error 404</span>
        <h1 class="section__title">Page not found</h1>
        <p class="section__subtitle">The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.</p>
      </header>
      <a class="btn btn--primary" href="/">Back to the portfolio</a>
    </div>
  </main>
</body>
</html>
`;
}

export function renderSitemap(d) {
  const today = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${esc(d.site.url)}</loc>
    <lastmod>${today}</lastmod>
  </url>
</urlset>
`;
}

export function renderRobots(d) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${d.site.url}sitemap.xml\n`;
}

export function renderFavicon(d) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#090d16"/>
  <text x="32" y="43" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="30" font-weight="700" fill="#2dd4bf">${esc(d.person.initials)}</text>
</svg>
`;
}

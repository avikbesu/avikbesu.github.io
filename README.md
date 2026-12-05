# Avik Mandal — portfolio site

Personal portfolio and résumé site, live at **<https://avikbesu.github.io/>**.

Everything personal (summary, experience, skills, projects, certifications, contact) lives in **one file: [`resume.yaml`](resume.yaml)**. A small Node build turns it into the website **and** the downloadable résumé PDF, and GitHub Actions publishes it to GitHub Pages. You never edit generated HTML or the PDF by hand.

```
resume.yaml ──► node build/build.mjs ──► dist/ ──► GitHub Pages
                 │                        ├─ index.html, 404.html, sitemap.xml, robots.txt, favicon.svg
                 │                        ├─ assets/resume/avik-mandal-de-ai-se.pdf      (rendered by Chromium)
                 │                        └─ assets/img/og-image.png, apple-touch-icon.png (rendered by Chromium)
                 └─ copies the hand-written css/, js/, assets/fonts, assets/icons
```

The site itself is plain HTML + CSS + vanilla JS: no framework, no tracking, works without JavaScript.

---

## Run it locally (no GitHub Actions needed)

### 1. Prerequisites
- **Node.js 22** or newer (`node --version`)
- **Python 3** or any static file server, for the preview (the page uses an ES module, so opening `index.html` straight from disk with `file://` will not work)

### 2. One-time setup
```bash
cd build
npm ci                          # installs js-yaml and Playwright (about 20 MB)
npx playwright install chromium # only needed for the PDF and share images
cd ..
```
Already have Chrome/Chromium? Skip the second command and point the build at it with `CHROMIUM_PATH=/path/to/chrome`.

### 3. Build and preview
```bash
node build/build.mjs                       # builds everything into dist/
python3 -m http.server --directory dist 8000
```
Open <http://localhost:8000>.

### Build modes
| Command | What it does | Needs Chromium |
|---|---|:-:|
| `node build/build.mjs` | Full build: site + PDF + share images into `dist/` | yes |
| `node build/build.mjs --no-render` | Site only, fastest for text/layout edits. Reuses the PDF already committed in `assets/resume/` | no |
| `node build/build.mjs --validate` | Parses and validates `resume.yaml` and dry-runs every generator; writes nothing | no |
| `node build/build.mjs --pdf-only` | Re-renders only the PDF into `assets/resume/` (what CI commits) | yes |

Tip: while editing, keep the server running and re-run `node build/build.mjs --no-render` after each change, then refresh the browser.

---

## Update your content

1. Edit **`resume.yaml`**.
2. Check it: `node build/build.mjs --validate` (fast, tells you exactly what is wrong and where).
3. Preview: `node build/build.mjs` and open <http://localhost:8000>.
4. Commit and push. GitHub Actions rebuilds and republishes the site and the PDF.

### What lives where
| To change… | Edit |
|---|---|
| Name, headline, email, phone, links | `person:` |
| Hero text | `summary:` |
| "What I build" cards and skill levels | `focus:` |
| Jobs, bullets, tech tags | `experience:` |
| Skills section | `skills:` (and `skill_filters:` for the filter buttons) |
| Project cards | `projects:` |
| Certifications / education | `certifications:` / `education:` |
| Hero metrics (optional) | `highlights:` (leave `[]` to hide the row) |
| Section titles and subtitles | `sections:` |
| Words that must never be published | `forbidden_terms:` |

### Conventions in `resume.yaml`
```yaml
# **double asterisks** = bold on the website, plain text in the PDF
- "Built a **low-code framework** that cut delivery time."

# one value for the site, another for the PDF
org:
  site: Commonwealth Bank of Australia · Enterprise Service Domain Platform
  pdf: Commonwealth Bank of Australia

# show a bullet / tag / paragraph in only one output
bullets:
  - only: site
    text: "Visible on the website, left out of the PDF."
tech:
  - { name: PostgreSQL, only: pdf }

# add a job (dates are YYYY-MM, or "present")
experience:
  - role: Senior Data Engineer
    org: Example Corp
    start: 2024-01
    end: present
    bullets: ["…"]
    tech: [Spark, Airflow]

# a certification (the site merges certifications and education into one timeline sorted by year)
certifications:
  - { name: Example Certification, issuer: Example Org, year: 2026 }

# hero metrics are optional
highlights:
  - { value: "~500K", label: User records processed daily }
```

The build **fails with a readable message** (and publishes nothing) when:
- a required field is missing, a date is malformed, a skill level is unknown, or there is an unknown top-level key (typo guard);
- a `forbidden_terms` entry or your phone number shows up on the website;
- the PDF grows beyond `resume.max_pages` (currently 2) — trim `resume.yaml`.

The phone number (`person.phone`) is printed in the **PDF header only**. Delete that line to leave it out.

Full schema notes: [`.claude/docs/build-pipeline.md`](.claude/docs/build-pipeline.md).

### Changing the look (not the content)
| To change… | Edit |
|---|---|
| Colors, spacing, fonts, both themes | `css/tokens.css` (all design values live here) |
| Layout, components | `css/layout.css`, `css/components.css` |
| Behaviour (theme toggle, nav, filters, copy) | `js/main.js` |
| Page structure / HTML | `build/lib/site.mjs` |
| PDF layout | `build/lib/pdf.mjs` |
| Share image / touch icon | `build/lib/images.mjs` |

Design and accessibility rules (dark and light themes, WCAG AA contrast, keyboard use, mobile-first) are in [`.claude/docs/`](.claude/docs/). Start with [`checklist.md`](.claude/docs/checklist.md).

---

## Publishing

### Normal flow: GitHub Actions
Push to `main`, or run it by hand from the *Actions* tab (*Run workflow*). The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs:

| Stage | What happens |
|---|---|
| 1 · Validate | Parses and validates `resume.yaml` |
| 2a · PDF | Renders the PDF and commits `assets/resume/avik-mandal-de-ai-se.pdf` to the branch (only when it changed) |
| 2b · Website | Builds the site |
| 2c · Publish | Deploys it to GitHub Pages (default branch only) |
| 2d · Verify | Checks the live URL is up and serving this build |
| 3 · Summary | Shows every stage and step (completed, skipped, failed) with failure messages on the run page |

The workflow runs only for pushes to `main` and manual runs; a manual run from another branch validates and builds but does not publish.

**One-time GitHub setting:** *Settings → Pages → Build and deployment → Source: **GitHub Actions***.

Because CI may commit a refreshed PDF to the branch, run `git pull` before your next push if a push is rejected.

### Without GitHub Actions (optional)
Any static host works: run `node build/build.mjs` and upload the contents of `dist/`. To use GitHub Pages without Actions, push `dist/` to a branch and select it under *Settings → Pages → Source: Deploy from a branch*:

```bash
node build/build.mjs
cd dist && git init -b gh-pages && git add -A && git commit -m "Deploy site"
git push -f https://github.com/avikbesu/avikbesu.github.io.git gh-pages
```
This repository itself publishes through Actions, so the setting above must stay on *GitHub Actions* unless you switch on purpose.

---

## Project layout
```
resume.yaml                 all content (single source of truth)
build/
  build.mjs                 orchestrator (build / --no-render / --validate / --pdf-only)
  lib/                      load + validate (load.mjs), HTML (site.mjs), PDF (pdf.mjs), images, text helpers
  ci-summary.mjs            writes the run summary on the Actions page
  ci-commit-pdf.sh          race-safe commit of the generated PDF
  ci-verify-site.mjs        live-site health check (also runnable by hand, see below)
css/  js/  assets/          hand-written styles, script, fonts and icon sprite (copied as-is)
assets/resume/              the generated PDF (committed by CI)
.github/workflows/          the deploy pipeline
.claude/                    project guidance and design/engineering docs
dist/                       build output (git-ignored)
```

Check a deployed site by hand:
```bash
SITE_URL=https://avikbesu.github.io/ node build/ci-verify-site.mjs
```

## Troubleshooting
| Symptom | Fix |
|---|---|
| `Build failed: resume.yaml is invalid …` | Read the listed paths (for example `experience[0]`) and fix those lines |
| `Forbidden term(s) in index.html: …` | Remove the term from `resume.yaml`, or from `forbidden_terms` if it is allowed now |
| `Résumé PDF is 3 pages; resume.max_pages is 2` | Shorten bullets or tags, or raise `resume.max_pages` on purpose |
| `Executable doesn't exist` (Playwright) | `cd build && npx playwright install chromium`, or set `CHROMIUM_PATH` |
| Blank page or no styles when opening `dist/index.html` directly | Use the local server (`python3 -m http.server --directory dist 8000`), not `file://` |
| Site shows a 404 after pushing | *Settings → Pages → Source* must be **GitHub Actions** |
| Deploy fails with "branch not allowed to deploy" | *Settings → Environments → github-pages → Deployment branches*: allow `main` |
| `git push` rejected after a CI run | CI committed a new PDF: `git pull`, then push again |

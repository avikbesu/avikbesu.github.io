# Build Pipeline: resume.yaml → website + résumé PDF → GitHub Pages

`resume.yaml` (repo root) is the **single source of truth** for every piece of personal content. A small Node build (`build/`) turns it into the whole published site; GitHub Actions runs it and deploys to Pages. The user asked for this pipeline, so the "no build step" default no longer applies — but the **output is still plain HTML/CSS/JS** with no runtime framework.

```
resume.yaml ──► build/build.mjs ──► dist/            ──► GitHub Pages
                 │                   index.html, 404.html, sitemap.xml, robots.txt, favicon.svg
                 │                   assets/resume/<filename>.pdf     (Chromium, A4)
                 │                   assets/img/og-image.png, apple-touch-icon.png   (Chromium)
                 └─ copies the hand-written css/, js/, assets/fonts/, assets/icons/
```

## What to edit
| Change | Edit |
|---|---|
| Any wording, role, bullet, skill, project, certification, link | `resume.yaml` |
| Page layout / HTML structure | `build/lib/site.mjs` |
| PDF layout | `build/lib/pdf.mjs` |
| Share image / touch icon | `build/lib/images.mjs` |
| Styles, behaviour, fonts, icon sprite | `css/`, `js/`, `assets/` (hand-written, copied as-is) |

**Never edit generated files.** `dist/` is git-ignored; the only generated file in git is `assets/resume/avik-mandal-de-ai-se.pdf`, committed by CI (job 2a) — never by hand.

## resume.yaml conventions
- `**text**` → bold on the website, plain text in the PDF.
- Any string may be per-target: `{ site: "…", pdf: "…" }` (e.g. the CBA org line, the SC Nexus role title).
- List items (summary paragraphs, bullets, tech tags) may be `{ text: "…", only: site | pdf }` to appear in one output only.
- Top-level keys: `site`, `person`, `resume` (`filename`, `max_pages`), `forbidden_terms`, `summary`, `highlights`, `sections`, `focus`, `experience`, `skill_filters`, `skills`, `projects`, `certifications`, `education`. Unknown keys fail the build (typo guard).
- `focus[].skills` (site only) lists the skills on each "What I build" card as `{ name, level }` with `level` = `expert` (3 dots) | `advanced` (2) | `proficient` (1). Levels are self-assessed; an unknown level fails the build. The cards use CSS subgrid so icon, title, text and skill list align across the row (4 across ≥ 64rem, 2 × 2 ≥ 40rem, stacked below).
- `person.badge` (`{ role, org }`, site only, required) is the pill above the name, rendered as `role • org`. `person.keywords` now only feeds the PDF header (`headline | A | B`).
- `highlights` (hero metrics, site only) is optional: `highlights: []` hides the row; each entry needs `value` and `label`.
- Validation fails the build for: missing required fields, bad dates (`YYYY-MM` or `present`), `focus.icon` not in `assets/icons/sprite.svg`, unknown skill-filter ids, unbalanced `**`, a `site.url` that is not `https://…/`.

## Guard rails (build fails, nothing is published)
- **`forbidden_terms`** — internal system names / phone numbers must never appear in `index.html`, `404.html` or the résumé. Add terms here whenever the owner says "don't publish X".
- **`resume.max_pages`** — the PDF must stay within it (currently 2).
- `person.phone` is printed in the **PDF header only**; the build fails if it (or its 10 digits) appears in `index.html` or `404.html`. Remove the `phone` key to drop it from the PDF.
- Content rules in `content-guidelines.md` still apply (SC Nexus / Nexus is the approved exception).

## Owner-requested differences between site and PDF
- CBA role: the PDF heading has **no platform name** and **no Aurora/Athena/Iceberg bullet** (those tools stay in its Tech line); the site keeps both. The PDF's CBA Tech line also lists PostgreSQL, Shell Scripting and S3.
- The wording is shared otherwise (professionally refined: Oxford commas, active verbs, "one minute" spelled out).

## Local commands
```bash
cd build && npm ci                    # once (set PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 if Chromium is already installed)
node build/build.mjs                  # full build → dist/ (needs Chromium: npx playwright install chromium)
node build/build.mjs --no-render      # HTML only, skips PDF + images (fast)
node build/build.mjs --validate       # CI step 1: parse + validate + dry-run, writes nothing
node build/build.mjs --pdf-only       # CI step 2a: refresh assets/resume/<name>.pdf only
CHROMIUM_PATH=/path/to/chrome node build/build.mjs   # use a specific Chromium
cd dist && python3 -m http.server 8000               # preview
```

## CI / deployment (`.github/workflows/deploy.yml`)
```
1 · Validate resume.yaml ──┬─► 2a · Résumé PDF ─ renders the PDF, commits assets/resume/<name>.pdf to the branch
   (parse + schema +      │
    dry-run generators)   └─► 2b · Generate website ─► 2c · Publish to GitHub Pages ─► 2d · Verify live site

3 · Summary (always runs) ─ stage table, step breakdown, failure messages → the run's Summary page
```
- **Triggers:** push to `main` and manual dispatch only (no branch or pull-request runs, so run `node build/build.mjs` locally to validate before merging). A manual run from a branch other than the repository's **default branch** (`github.event.repository.default_branch`) validates and builds but does not publish.
- **1 · Validate** runs `node build/build.mjs --validate`: parses the YAML, checks the schema, generates the HTML in memory and applies the forbidden-term guard. If it fails, 2a/2b/2c are skipped.
- **2a · PDF** runs `--pdf-only`, uploads the PDF as the `resume-pdf` artifact and commits `assets/resume/*.pdf` to the branch the run is on (`[skip ci]`, bot author). The commit is skipped when the content is unchanged (Chromium's creation date / ID are ignored when comparing), so there is no commit per run. `build/ci-commit-pdf.sh` makes it race-safe (quick successive pushes start overlapping runs): it re-syncs to the branch tip when only `assets/resume/` moved, skips ("superseded") when newer source commits exist, and retries a rejected push up to 3 times. Needs `contents: write`; if `main` is branch-protected, allow `github-actions[bot]` to push or the step fails.
- **2b · Website** runs the full build into `dist/` (it renders its own copy of the PDF, so the deployed site never depends on the commit from 2a) and uploads it as the Pages artifact. **2c** deploys it, only for `main`.
- **2d · Verify live site** (`build/ci-verify-site.mjs`) runs after a successful publish. It retries for up to 5 minutes (Pages needs a moment to propagate) until the live URL answers 200, **serves this run's build** (each build stamps its commit SHA in an HTML comment), every local asset the page references loads, the résumé PDF is a real PDF, `robots.txt` / `sitemap.xml` are served and an unknown path returns the 404 page. Any failure fails the stage with the list of problems in the summary. Run it by hand: `SITE_URL=https://avikbesu.github.io/ node build/ci-verify-site.mjs`.
- **3 · Summary** (`build/ci-summary.mjs`) reads this run's jobs/steps from the Actions API (`actions: read`, `checks: read`) and shows ✅ completed / ⏭️ skipped / ❌ failed per stage and step, plus the build's error message for failed stages (emitted as a `::error::` annotation by `build.mjs`). Job names in the workflow and the `STAGES` list in that script must stay in sync.
- One-time repo setting: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
- Cache-busting: asset URLs carry `?v=<content hash>`; the CSP hash of the inline theme script is computed from the same string the page ships (`THEME_SCRIPT` in `build/lib/site.mjs`).

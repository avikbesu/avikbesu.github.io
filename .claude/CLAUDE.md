# avikbesu.github.io — Personal Portfolio Website

Static personal portfolio/resume site, published with GitHub Pages from `main`.
Structural inspiration: https://rbm897.github.io/ (reviewed — see `docs/reference-review.md`).
Structure and patterns are borrowed; **content, copy and branding are never copied.**

## Read before changing anything

| Doc | Read it when |
|---|---|
| `docs/site-structure.md` | adding/moving sections, files, or pages |
| `docs/design-system.md` | touching CSS, colors, type, spacing, themes |
| `docs/ui-guidelines.md` | building or changing any component/interaction |
| `docs/engineering-practices.md` | HTML semantics, a11y, performance, SEO, JS, deploy |
| `docs/content-guidelines.md` | writing or editing visible text |
| `docs/reference-review.md` | wondering why a decision was made, or what to improve over the reference |
| `docs/resume-pdf.md` | the résumé content changes (the PDF must match the site) |
| `docs/checklist.md` | before every commit / publish |

## Non-negotiables

1. **No build step by default.** Plain HTML + CSS + vanilla JS, served as-is by GitHub Pages. Add tooling only if the user asks.
2. **One source of truth for design values:** CSS custom properties in `css/tokens.css`. No hard-coded colors, radii, or spacing in component CSS.
3. **Accessible by default:** semantic landmarks, keyboard reachable, visible focus, WCAG 2.2 AA contrast in *both* themes, `prefers-reduced-motion` respected.
4. **Works without JS** for all content. JS only enhances (theme toggle, mobile nav, scroll-spy, filters).
5. **Dark and light themes** both first-class; no flash of wrong theme on load.
6. **Mobile-first**, tested at 360px, 768px, 1280px.
7. **No third-party trackers, no cookie banners needed.** Self-host fonts when possible.
8. **Placeholders over invention:** never fabricate employers, metrics, certifications or links. Use `TODO(content):` markers and tell the user.

## Conventions

- BEM-style class names (`block__element--modifier`); no IDs for styling.
- 2-space indentation; UTF-8; LF line endings; files end with a newline.
- Lowercase-kebab-case file names. Images in `assets/img/`, documents in `assets/docs/`.
- Commits: imperative, scoped (`feat(projects): add card filter`). Do not push to `main` directly unless asked; develop on the session branch.
- Do not open a PR unless asked.

## Quick verify (no tooling required)

```bash
python3 -m http.server 8000      # then open http://localhost:8000
```
Run through `docs/checklist.md` — Lighthouse (Perf/A11y/Best-Practices/SEO all ≥ 95) and keyboard-only pass are the gate.

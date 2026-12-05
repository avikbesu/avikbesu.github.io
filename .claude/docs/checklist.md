# Pre-commit / Pre-publish Checklist

## Every change
- [ ] Uses design tokens only (no raw hex/px for colors, radii, spacing in components)
- [ ] Works in **dark and light** themes (toggle, then hard-reload each)
- [ ] Checked at **360px, 768px, 1280px**; no horizontal scroll
- [ ] **Drag the window** from 320px to 2560px: no overflow, hero text/cards/highlights span the same container as the nav, grid items in a row share heights, nothing wraps awkwardly (e.g. a number splitting across lines)
- [ ] Keyboard-only: tab order sensible, focus ring always visible, Esc closes menus
- [ ] No inline styles / handlers; no console errors; no unused CSS/JS added
- [ ] Page is still readable with JavaScript disabled
- [ ] No fabricated content; `TODO(content)` markers listed to the user
- [ ] External links have `rel="noopener noreferrer"`

## Before release
- [ ] Lighthouse (mobile): Performance, Accessibility, Best Practices, SEO all ≥ 95
- [ ] axe / WAVE: zero critical issues; contrast OK in both themes
- [ ] W3C HTML validation passes
- [ ] `title`, meta description, canonical, OG/Twitter tags, `og-image.png` present and correct
- [ ] JSON-LD `Person` validates (Rich Results / schema.org validator)
- [ ] `node build/build.mjs` succeeds locally (PDF ≤ `max_pages`, no forbidden terms); `dist/` contains `favicon.svg`, `apple-touch-icon.png`, `robots.txt`, `sitemap.xml`, `404.html`, `.nojekyll`
- [ ] `node build/build.mjs --validate` passes; the GitHub Actions run is green (read its Summary page); Pages source is set to **GitHub Actions**
- [ ] Résumé PDF regenerated from `resume.yaml` (never hand-edited), accessible filename, size reasonable (< 300 KB)
- [ ] Reduced-motion tested (OS setting on) — nothing important depends on animation
- [ ] Print preview (Ctrl/Cmd+P) looks like a clean résumé
- [ ] All internal anchors resolve; nav labels == section ids
- [ ] Live URL verified after deploy; social share preview checked

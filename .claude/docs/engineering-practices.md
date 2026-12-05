# Engineering Practices

## HTML
- `<!doctype html>`, `<html lang="en">`, `<meta charset>`, `<meta name="viewport" content="width=device-width, initial-scale=1">` (never disable zoom).
- Landmarks: one `header`, `nav[aria-label]`, one `main#main-content`, `footer`. Sections use `aria-labelledby` pointing at their `h2`.
- Use the right element: `button` for actions, `a` for navigation, `ul/li` for lists, `time[datetime]` for dates, `article` for self-contained items.
- No inline `style=""`, no inline `on*=` handlers. IDs are for anchors/ARIA only.
- Validate with the W3C validator before releasing.

## Accessibility (WCAG 2.2 AA)
- Skip link first in `<body>`, visible on focus.
- Full keyboard operability; logical tab order = DOM order; visible `:focus-visible`.
- Contrast verified in both themes; `color-scheme` set; support forced-colors (`@media (forced-colors: active)` — keep borders on cards/buttons).
- Text resizable to 200% without loss; layouts use `rem`/`ch`, not fixed px heights.
- Touch targets ≥ 44px; adequate spacing between adjacent targets.
- Menus/toggles expose state: `aria-expanded`, `aria-pressed`, `aria-current`.
- Dynamic updates announced politely (`aria-live="polite"`); no focus traps; Esc closes overlays.
- Images have meaningful `alt` (or `alt=""`); icon-only controls have accessible names.
- Test: keyboard-only pass, screen reader smoke test (VoiceOver/NVDA), axe/Lighthouse.

## Performance (targets: Lighthouse ≥ 95 on all four, LCP < 2s on 4G, CLS < 0.05, INP < 200ms)
- Total transferred on first load **< 150 KB** excluding the résumé PDF.
- Self-host fonts (WOFF2, subset, `font-display: swap`, preload main weight); avoid render-blocking third-party CSS.
- Critical CSS is small enough to ship as one file; `<script defer>` / `type="module"` for JS; no jQuery/frameworks.
- Images: modern formats, explicit dimensions (prevents CLS), lazy-load below the fold, never lazy-load the LCP image.
- Cache busting without a build: bump `?v=` on change (acceptable), or hash filenames if a build is added.
- Avoid layout-thrashing scroll handlers — use `IntersectionObserver`; animate only `transform`/`opacity`.
- Keep the DOM small (< 1,500 nodes); repeat inline SVG via a sprite.

## SEO & sharing
Every page `<head>` includes:
```html
<title>Name — Role</title>                       <!-- ≤ 60 chars -->
<meta name="description" content="…">            <!-- 120–160 chars, outcome-oriented -->
<link rel="canonical" href="https://avikbesu.github.io/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="…">
<meta property="og:title" content="…">
<meta property="og:description" content="…">
<meta property="og:url" content="https://avikbesu.github.io/">
<meta property="og:image" content="https://avikbesu.github.io/assets/img/og-image.png"> <!-- 1200×630 -->
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#090d16" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#f8fafc" media="(prefers-color-scheme: light)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```
- JSON-LD `Person` (name, jobTitle, url, sameAs: [GitHub, LinkedIn]) in `<script type="application/ld+json">`.
- Ship `robots.txt` (allow all + sitemap URL), `sitemap.xml`, and a custom `404.html`.
- Don't stuff the `keywords` meta (ignored by search engines).

## JavaScript
- Vanilla ES2020, one deferred module, wrapped in feature checks. **Site must be fully readable with JS off.**
- Small, single-purpose functions; query DOM once; event delegation for lists.
- Storage access always in `try/catch` (private mode); namespace keys (`theme`).
- Clipboard: `navigator.clipboard.writeText` with graceful fallback and visible success/failure feedback.
- No console output, no dead code, no global variables.
- Respect `prefers-reduced-motion` in any JS-driven animation.

## Security & privacy
- All external links `rel="noopener noreferrer"`.
- Add a `<meta http-equiv="Content-Security-Policy">` (GitHub Pages can't set headers): `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self' 'sha256-<hash of inline theme script>'`.
- No analytics by default; if added, use a cookieless privacy-friendly option and disclose it in the footer.
- Don't publish a raw email address or phone number in plain text unless the user wants it; prefer `mailto:` + contact form service/social links.
- Never commit secrets or personal documents beyond the intended résumé.

## Deployment (GitHub Pages)
- Deployed by GitHub Actions (`.github/workflows/deploy.yml`): Settings → Pages → Source **GitHub Actions**. The build writes `.nojekyll` into `dist/`. See `build-pipeline.md`.
- Develop on the session branch; merge to `main` when the user decides (PR only if asked).
- After deploy: check the live URL, run Lighthouse, test share preview (LinkedIn Post Inspector / Open Graph debugger), confirm `robots.txt`, `sitemap.xml`, 404 page.

## Code quality
- Lint-free by eye or with optional tools run via `npx` (no repo dependencies): `html-validate`, `stylelint`, `prettier --check`, `pa11y`/`axe`.
- Comments explain *why*, not what. Section banner comments in CSS/JS to aid navigation.
- Keep files small and cohesive; delete unused CSS/JS before release.

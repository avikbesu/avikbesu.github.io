# Site Structure

## File layout

Source (committed):

```
/
├── resume.yaml                # single source of content → site + PDF
├── build/                     # generators (Node): build.mjs, lib/{load,site,pdf,images,text}.mjs
├── .github/workflows/deploy.yml
├── css/
│   ├── tokens.css             # design tokens + both themes (ONLY place for raw values)
│   ├── base.css               # reset, typography, element defaults, focus ring, print-agnostic basics
│   ├── layout.css             # container, section, grids, header/footer
│   ├── components.css         # buttons, cards, badges, tags, timeline, toast…
│   └── print.css              # @media print (loaded with media="print")
├── js/
│   └── main.js                # deferred ES module: theme toggle, nav, scroll-spy, filters, copy
#   (theme-init is an INLINE <script> in each page <head>, defined once as THEME_SCRIPT in build/lib/site.mjs;
#    the build computes its sha256 for the CSP meta tag automatically)
├── assets/
│   ├── fonts/                 # self-hosted WOFF2
│   └── icons/sprite.svg
└── .claude/                   # this documentation
```

Generated into `dist/` (git-ignored; see `build-pipeline.md`): `index.html`, `404.html`, `robots.txt`, `sitemap.xml`, `favicon.svg`, `apple-touch-icon.png`, `.nojekyll`, `assets/img/og-image.png` (1200×630), `assets/resume/avik-mandal-de-ai-se.pdf`.

Start simpler if wanted (one `style.css` + one `script.js`), but keep the **internal section order** of the CSS the same so splitting later is mechanical.

## Page sections (order matters)

1. **Skip link** → `#main-content`
2. **Header / nav** — sticky; brand, anchor links, theme toggle, hamburger < 768px
3. **Hero** (`#about`) — role • employer pill (`person.badge`), name (`h1`), role, one summary paragraph (the site-only `summary` entries joined), 3 CTAs (résumé PDF primary, jump to experience, LinkedIn), LinkedIn/GitHub text links, optional headline metrics (`highlights`)
4. **Focus areas** — 3–4 cards describing what you do (icon, title, one line)
5. **Experience** (`#experience`) — reverse-chronological timeline
6. **Skills** (`#skills`) — grouped by category, optional filter
7. **Projects** (`#projects`) — card grid, each with outcome + stack + link
8. **Credentials** (`#credentials`) — certifications, education
9. **Contact** (`#contact`) — mailto, social links, copy buttons
10. **Footer** — © year, back-to-top, source link

Rules:
- Section `id` == nav `href` == nav label (lowercase of label). Keep them aligned.
- Every section opens with the **header pattern**: `eyebrow` (small caps label) → `h2` → one-line subtitle.
- One `h1` per page. Headings never skip levels.
- Alternate section backgrounds (`--color-bg` / `--color-bg-alt`) for visual rhythm.
- Add a section only when there's real content for it; hide empty ones rather than ship placeholders.

## Section skeleton

```html
<section id="projects" class="section" aria-labelledby="projects-title">
  <div class="section__inner">
    <header class="section__header">
      <span class="section__eyebrow">Selected work</span>
      <h2 id="projects-title" class="section__title">Projects</h2>
      <p class="section__subtitle">One line on what the reader will find.</p>
    </header>
    <!-- grid / list / timeline -->
  </div>
</section>
```

## When to add pages

Stay single-page while content is ≤ ~7 sections. Add `/projects/<slug>/` when a project needs problem → approach → outcome → screenshots. Pages share the same `<head>` partial (copy-paste, keep in sync) and header/footer markup.

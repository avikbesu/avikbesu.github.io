# Site Structure

## Target file layout (GitHub Pages, no build)

```
/
├── index.html                 # the whole single-page portfolio
├── 404.html                   # branded not-found page
├── robots.txt
├── sitemap.xml
├── site.webmanifest           # optional
├── favicon.svg  favicon.ico  apple-touch-icon.png
├── css/
│   ├── tokens.css             # design tokens + both themes (ONLY place for raw values)
│   ├── base.css               # reset, typography, element defaults, focus ring, print-agnostic basics
│   ├── layout.css             # container, section, grids, header/footer
│   ├── components.css         # buttons, cards, badges, tags, timeline, toast…
│   └── print.css              # @media print (loaded with media="print")
├── js/
│   └── main.js                # deferred ES module: theme toggle, nav, scroll-spy, filters, copy
#   (theme-init is an INLINE <script> in each page <head>; keep it identical in index.html and 404.html —
#    its sha256 is whitelisted in the CSP meta tag, so re-hash whenever it changes)
├── assets/
│   ├── fonts/                 # self-hosted WOFF2
│   ├── img/                   # og-image.png (1200×630), project screenshots (AVIF/WebP + fallback)
│   ├── icons/sprite.svg
│   └── resume/avik-mandal-de-ai-se.pdf   # generated — see docs/resume-pdf.md
├── projects/<slug>/index.html # only if a project deserves a case study
└── .claude/                   # this documentation
```

Start simpler if wanted (one `style.css` + one `script.js`), but keep the **internal section order** of the CSS the same so splitting later is mechanical.

## Page sections (order matters)

1. **Skip link** → `#main-content`
2. **Header / nav** — sticky; brand, anchor links, theme toggle, hamburger < 768px
3. **Hero** (`#about`) — name (`h1`), role, 2–3 sentence summary, primary CTAs (resume, contact), social links, 3–4 headline metrics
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

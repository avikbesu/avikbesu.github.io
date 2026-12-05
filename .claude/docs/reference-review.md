# Reference Review — rbm897.github.io

Reviewed 2026-12-05 by downloading the live `index.html`, `style.css` (~1,500 lines / 33 KB) and `script.js` (~240 lines / 8 KB).
Purpose: learn the *structure and patterns*. Do not reuse its text, metrics, or identity.

## What it is

A **single-page, zero-build static site**: one `index.html`, one stylesheet, one script, one asset folder (`assets/resume.pdf`). Hand-written HTML/CSS/vanilla JS. Fonts from Google Fonts (Plus Jakarta Sans + JetBrains Mono). No framework, no bundler, no images (SVG icons are inlined).

```
/
├── index.html
├── style.css          (versioned via ?v=2.2 for cache-busting)
├── script.js          (deferred)
└── assets/resume.pdf
```

## Page anatomy (top → bottom)

| # | Block | Notes |
|---|---|---|
| – | Skip link | first focusable element |
| – | Sticky header + nav | brand mark, 6 anchor links, theme toggle, hamburger on mobile; translucent + `backdrop-filter` blur |
| 1 | **Hero** (`#about`) | status badge, `h1` name, role line, short bio with bolded outcomes, 3 CTAs (resume download / jump to experience / LinkedIn), social links, **4-up metric cards** |
| 2 | **Pillars** | "core expertise" — 4 cards with icon + title + blurb |
| 3 | **Experience** (`#experience`) | vertical **timeline** of `article` cards: role, company, badge, period pill, achievement bullets |
| 4 | **Skills** (`#skills`) | category cards (10) + **filter buttons** (`aria-selected`), tag chips |
| 5 | **Projects** (`#projects`) | grid of cards: type tag, metric badge, title, description, tech tag cloud |
| 6 | **Credentials** (`#certifications`) | certifications + education cards |
| 7 | **Contact** (`#contact`) | single box, one-click **copy** buttons + toast |
| – | Footer | links, back-to-top |

Section header pattern repeated everywhere: **eyebrow → h2 → subtitle**. Sections alternate `bg` / `bg-alt` for rhythm.

## What it does well (adopt)

- **Design tokens in `:root`** (type, radii, transitions, full color set) → themes are just token swaps.
- **Dark + light themes** via `data-theme` on `<html>`; tiny inline `<head>` script applies stored/system preference *before paint* (no flash); `localStorage` persistence; follows OS changes until user chooses; `color-scheme` set.
- **Accessibility basics:** skip link, `lang`, landmarks (`header/nav/main/section/footer`), `aria-label` on nav, `aria-expanded` on hamburger, `aria-selected` on filters, `aria-hidden` on decorative icons, `rel="noopener noreferrer"` on external links.
- **Scroll-spy** with `IntersectionObserver` (cheap, no scroll listeners); `scroll-padding-top` offsets the sticky header; `scroll-behavior: smooth`.
- **Metric-led storytelling:** quantified outcomes up top (cards) and per project (badge).
- **Fluid grids** with `repeat(auto-fit, minmax(240–310px, 1fr))` — few breakpoints (900 / 768 / 480).
- **Print stylesheet** so the page doubles as a printable resume.
- **Progressive enhancement:** all content is in HTML; JS only adds behavior; clipboard has an `execCommand` fallback.
- Meta basics: description, Open Graph title/description/url, `viewport`, `preconnect` for fonts.

## Gaps / improvements to make in *our* version

| Area | Reference does | We should |
|---|---|---|
| Social preview | OG text only, **no `og:image`**, no Twitter card | Add 1200×630 `og:image`, `twitter:card`, `og:site_name`, canonical URL |
| Structured data | none | Add JSON-LD `Person` (+ `WebSite`) |
| Crawl/index | no `robots.txt`, `sitemap.xml`, `404.html`, favicon (all 404) | Ship all four, plus `apple-touch-icon` and `manifest` if desired |
| Motion | animation present, **no `prefers-reduced-motion`** handling | Gate all non-essential motion behind a reduced-motion query |
| Token duplication | dark tokens declared 2× (`:root` and `[data-theme=dark]`, plus `body`/`html` selectors) | Declare each theme **once**: `:root` = dark default, `[data-theme="light"]` overrides |
| Fonts | render-blocking Google Fonts CSS from third party | Self-host WOFF2 subset, `font-display: swap`, preload the primary weight |
| Cache busting | manual `?v=2.2` | Fine without a build; bump on change, or hash file names if a build is added |
| Focus styles | only a handful of `:focus-visible` rules | One global, high-contrast `:focus-visible` ring |
| Inline styles | some (`style="display:inline-flex…"`) | None — use classes |
| Icons | long inline SVG repeated per use | `<svg><use href="#icon-x">` sprite to cut repetition |
| Images | none | If added: `width`/`height`, `loading="lazy"`, AVIF/WebP, meaningful `alt` |
| Project cards | not links, no repo/demo URLs | Each card links to repo/demo/case study with accessible names |
| Long page | single page, ~890 lines of HTML | Keep single-page while ≤ ~7 sections; split deep case studies to `/projects/<slug>/` |
| Contact | copy-to-clipboard only | Also a plain `mailto:` link; avoid exposing raw email to scrapers if that matters |
| Nav "Credentials" label vs `#certifications` id | mismatch | Keep labels and ids aligned |

## Takeaway

The reference is a good template for **IA, token system, theming and accessibility fundamentals**. Our version should keep that backbone and fix the SEO/social, motion, font-loading and token-duplication gaps above.

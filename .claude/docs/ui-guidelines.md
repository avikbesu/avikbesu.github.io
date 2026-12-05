# UI Guidelines

Principles: **clarity over decoration, content first, consistent rhythm, fast, accessible.** A recruiter should grasp who you are, what you do and how to reach you in ≤ 10 seconds without scrolling past the hero.

## Hero
- `h1` = your name. Directly under: role/positioning line, then a 2–3 sentence summary led by outcomes, not adjectives.
- Above the name: a pill with a decorative accent dot, `role • employer` (employer in bold), from `person.badge`. It wraps with softer corners below 40rem.
- 3 CTAs, exactly **one primary** (Download résumé PDF); the other two are `btn--secondary` (Explore experience jump link, Connect on LinkedIn in a new tab). Under them, LinkedIn and GitHub text links.
- Optional **metric cards** (number + label), rendered only when `highlights` is non-empty. Only real, defensible numbers.
- Subtle radial glow background is fine; keep it decorative (`aria-hidden`, no layout impact).
- Whole hero fits in the first viewport at 360×640 with the primary CTA visible.

## Navigation
- Sticky, translucent (`backdrop-filter: blur`) with a solid fallback color via `@supports not`.
- ≤ 6 links. Active link follows scroll (IntersectionObserver, `rootMargin: -20% 0 -70% 0`), marked with `aria-current="true"` plus a visual underline/color.
- `scroll-padding-top` ≥ header height so anchors aren't hidden.
- Mobile: hamburger `<button aria-expanded aria-controls>`; closes on link click, outside click and **Esc**; focus returns to the button.
- Theme toggle always reachable (in the bar on desktop, inside the menu on mobile).

## Cards (pillars, projects, credentials)
- Structure: icon/type tag → title (`h3`) → one short description → footer (tags/links).
- Equal-height in a row (`grid` + `align-items: stretch`), same padding and radius everywhere.
- Hover: lift 2px (`transform`) + border color change; **never the only affordance** — clickable cards need a visible link/arrow and a focus ring.
- A whole-card link: use a stretched `::after` on the main `<a>`; don't nest interactive elements inside an `<a>`.
- Max ~3 lines of description in cards; push detail to the case-study page.

## Timeline (experience)
- `article` per role. Header: role (`h3`), company, period pill (`<time>` where possible). Body: 3–5 bullets.
- Bullet format: **verb + what + measurable result** (see `content-guidelines.md`). Bold at most one key phrase per bullet.
- Marker line decorative (`aria-hidden`); collapse to a single left rule on mobile.

## Skills
- Group by category; chips are plain text in a `<ul>` (not images/icons-only).
- If a filter is used: buttons with `aria-pressed`/`aria-selected`, announce result changes via `aria-live="polite"`, and show **everything** when JS is off.
- Don't show proficiency bars or star ratings — they're meaningless and inaccessible. Prefer grouping + "currently using" emphasis.

## Buttons & links
- Min target size **44×44px** (24×24 absolute floor, WCAG 2.2 AA).
- Variants: `primary` (filled accent), `secondary` (surface + border), `outline`/`ghost`. Same height, radius, icon size.
- Links in prose are underlined (or clearly distinguishable); `external` links get `target="_blank" rel="noopener noreferrer"` and an sr-only "(opens in new tab)".
- Icon-only buttons need `aria-label`; decorative icons `aria-hidden="true"`.

## Feedback & states
- **Every interactive element** defines: default, hover, `:focus-visible`, active, disabled.
- One global focus ring: `outline: 2px solid var(--color-accent); outline-offset: 3px;` — never `outline: none` without a replacement.
- Toast for copy actions: `role="status"` + `aria-live="polite"`, auto-dismiss ~3s, not blocking.
- Empty/error states for anything dynamic; 404 page offers a link home.

## Layout & spacing rhythm
- Everything snaps to the 4px scale. Section padding identical across sections.
- Single centered container; content never wider than ~1100px; text blocks ≤ 65ch.
- Visual hierarchy: size and weight first, color second. Max 3 type sizes per card.
- Whitespace is a feature — prefer more space to more dividers.

## Motion
- Purposeful only: entrance fade/translate (≤ 400ms), hover lift, theme cross-fade (≤ 250ms).
- No parallax, autoplay carousels, typewriter loops or scroll-jacking.
- Respect `prefers-reduced-motion` (see design-system.md).

## Imagery
- Prefer inline SVG for icons; sprite via `<use>`. Photos/screenshots: AVIF/WebP with fallback, explicit `width`/`height`, `loading="lazy"` below the fold, `decoding="async"`, descriptive `alt` (empty `alt=""` if decorative).
- Profile photo optional; if used, ≤ 40 KB, circular crop done in CSS.

## Print / résumé mode
- `print.css` hides header, CTAs, toggles, filters; forces white background/black text; `break-inside: avoid` on cards; expands any collapsed content; shows URLs for links (`a[href^="http"]::after { content: " (" attr(href) ")"; }` in print only).

## Do / Don't

| Do | Don't |
|---|---|
| Lead with outcomes and numbers | List buzzwords without context |
| One accent color, generous space | Gradients/neon everywhere |
| Keep every section scannable (≤ 5 bullets) | Walls of text |
| Test in both themes and at 360px | Design desktop only |
| Make every link/button obviously clickable | Rely on hover to reveal functionality |
| Keep the page usable with JS disabled | Hide content behind scripted reveals |

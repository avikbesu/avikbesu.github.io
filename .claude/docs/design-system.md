# Design System

All raw values live in `css/tokens.css` as CSS custom properties. Components consume tokens only.
Default theme = **dark**; light overrides via `[data-theme="light"]`. Declare each theme **once** (the reference declared dark three times — don't).

## Theming mechanics

```css
:root {                       /* dark = default */
  color-scheme: dark;
  /* …dark tokens… */
}
:root[data-theme="light"] {   /* only the differences */
  color-scheme: light;
  /* …light tokens… */
}
```

Inline in `<head>`, before the stylesheet (prevents flash of wrong theme):

```html
<script>
  (function () {
    try {
      var s = localStorage.getItem('theme');
      var t = (s === 'light' || s === 'dark') ? s
        : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
      document.documentElement.dataset.theme = t;
    } catch (e) {}
  })();
</script>
```

Toggle: a real `<button>` with `aria-pressed` or a dynamic `aria-label` ("Switch to light theme"). Follow OS changes only until the user picks explicitly.

## Current tokens (implemented in `css/tokens.css`; all text pairs verified ≥ 4.5:1 in both themes)

| Token | Dark | Light |
|---|---|---|
| `--color-bg` | `#090d16` | `#f8fafc` |
| `--color-bg-alt` | `#0e1526` | `#f1f5f9` |
| `--color-surface` | `#111a2e` | `#ffffff` |
| `--color-surface-hover` | `#16223b` | `#f8fafc` |
| `--color-fg` | `#f1f5f9` | `#0f172a` |
| `--color-fg-muted` | `#9aa8bc` | `#475569` |
| `--color-fg-subtle` | `#64748b` | `#64748b` (decorative only — fails AA for body text) |
| `--color-border` | `#1e293b` | `#e2e8f0` |
| `--color-control-border` | `#64748b` | `#64748b` (≥ 3:1: borders that identify buttons/filters) |
| `--color-accent` | `#2dd4bf` (teal) | `#0f766e` |
| `--color-accent-hover` | `#5eead4` | `#115e59` |
| `--color-accent-fg` (text on accent) | `#04110f` | `#ffffff` |
| `--color-accent-subtle` | accent @ 12% | accent @ 8% |

Rules:
- **One accent color.** Status colors (success/warn/danger) only if a component needs them.
- Contrast: body text ≥ 4.5:1, large text/UI borders ≥ 3:1, **in both themes**. Verify any token change.
- Never use color alone to convey state (add icon/text/underline).

## Typography

- Sans: a geometric/humanist UI font (e.g. Plus Jakarta Sans or Inter) + system fallback stack. Mono: JetBrains Mono for tags, code, dates.
- **Self-host WOFF2**, `font-display: swap`, subset to Latin, ≤ 2 families, ≤ 4 weights; `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the main body weight.
- Fluid scale with `clamp()`:

| Token | Value |
|---|---|
| `--text-xs` | `0.8125rem` |
| `--text-sm` | `0.9375rem` |
| `--text-base` | `1rem` |
| `--text-lg` | `clamp(1.125rem, 1.05rem + 0.4vw, 1.25rem)` |
| `--text-xl` | `clamp(1.375rem, 1.2rem + 0.9vw, 1.75rem)` |
| `--text-2xl` | `clamp(1.75rem, 1.4rem + 1.8vw, 2.5rem)` |
| `--text-hero` | `clamp(2.25rem, 1.5rem + 3.5vw, 3.75rem)` |

- Body `line-height: 1.6`; headings `1.15–1.25`; measure (paragraph width) ≤ `65ch`.
- Mono uppercase eyebrow: `0.75rem`, `letter-spacing: 0.08em`, accent color.

## Spacing, radii, elevation, motion

- **4px base spacing scale:** `--space-1 .25rem … --space-2 .5rem, -3 .75rem, -4 1rem, -6 1.5rem, -8 2rem, -12 3rem, -16 4rem, -24 6rem`.
- Section vertical padding: `clamp(3rem, 6vw, 6rem)`.
- Container: `--max-width: 1040–1120px`, side padding `clamp(1rem, 4vw, 2rem)`.
- Radii: `--radius-sm 6px`, `-md 10px`, `-lg 16px`, `-full 9999px`.
- Shadows: three levels (`sm/md/lg`), softer in light theme. Prefer borders over heavy shadows in dark.
- Motion tokens: `--transition-fast .15s`, `-normal .25s`, `-slow .4s cubic-bezier(.16,1,.3,1)`.
- Only animate `transform` and `opacity`. Wrap decorative motion:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important;
                           transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

## Breakpoints (mobile-first, `min-width`)

| Name | Width | Typical change |
|---|---|---|
| base | 0–479 | single column, hamburger nav |
| `sm` | 480 | 2-col metrics |
| `md` | 768 | inline nav, 2-col cards |
| `lg` | 1024 | 3-col grids, wider timeline |

Prefer intrinsic grids (`repeat(auto-fit, minmax(min(100%, 260px), 1fr))`) so few breakpoints are needed.

## CSS architecture

Order inside files: tokens → reset/base → layout → components → utilities → print. Specificity stays flat (single class selectors). No `!important` except the reduced-motion and print overrides. Use `:where()` for resets. Prefer logical properties (`margin-inline`, `padding-block`).

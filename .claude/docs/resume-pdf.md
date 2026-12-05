# Résumé PDF

The downloadable résumé lives at `assets/resume/avik-mandal-de-ai-se.pdf` and is linked from the hero ("Download résumé (PDF)").

## Source and rebuild
- Source: `.claude/resume/resume.html` (single A4 page set, system-independent: Inter is loaded from `assets/fonts/`).
- Rebuild from the repo root: `NODE_PATH=$(npm root -g) node .claude/resume/build-pdf.js`
  (needs Playwright + Chromium; nothing is added to the site's dependencies).
- Output must be **2 pages A4**, text selectable (ATS-friendly), with working email/LinkedIn/site links.

## Keep it in sync
Whenever the site's experience, skills or certifications change, edit `resume.html` the same way and rebuild — the PDF and the site must tell the same story.

## Content rules (same as the site)
- Apply `content-guidelines.md` naming rules: internal employer system names are replaced with descriptive phrases; **SC Nexus / Nexus** is the approved exception; no "(now Audax)".
- **No phone number** in the public PDF (it is publicly downloadable). Add one only if the owner asks.
- Wording was professionally refined from the owner's original résumé (facts and figures unchanged): consistent title, Oxford commas, active verbs, no repeated words, "one minute" spelled out. Current role uses present tense for ongoing work and past tense for delivered work. Owner-requested differences from the site:
  - The current CBA role has **no named platform** in its heading and **no Aurora/Athena/Iceberg bullet** (those tools stay in its Tech line; the site keeps the bullet and the org line).
  - The CBA Tech line also lists PostgreSQL, Shell Scripting and S3.

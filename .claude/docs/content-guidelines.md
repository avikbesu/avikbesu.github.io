# Content Guidelines

Content comes from the site owner and lives in **`resume.yaml`** (see `build-pipeline.md`; the site and PDF are generated from it). **Never invent** employers, titles, dates, metrics, certifications, links or quotes. If something is missing, insert `<!-- TODO(content): … -->` (and a visible neutral placeholder only in local drafts) and ask.

## Naming: internal system names
Résumé material often contains employer-internal project, platform, tool and codename labels. **Default: don't publish them** — replace each with a short descriptive phrase that says what it is:
- internal architecture-modelling tool → "enterprise architecture repository"
- internal data-catalog product → "enterprise data catalog"
- internal portal at the current employer → "Enterprise Service Domain Platform"

**Owner-approved exceptions (use these names as written):** *SC Nexus / Nexus* — the Banking-as-a-Service data platform at Standard Chartered GBS. Say "Nexus Banking-as-a-Service data platform" where it adds clarity.

Public, widely known technologies (Spark, Airflow, Jira, Kubernetes…) keep their names. Employer and client names appear only where the owner has chosen to show them. When unsure whether a name is internal, ask the owner before publishing it.

## Voice
- First person implied, active voice, concrete, confident but not boastful.
- Short sentences. No filler ("passionate", "results-driven", "synergy", "rockstar").
- Spell out acronyms on first use; keep tech names correctly cased (Kubernetes, GitHub, PostgreSQL).

## Hero summary (2–3 sentences)
1. Who you are + years/domain.
2. What you build / the kind of problems you solve.
3. One standout, verifiable outcome.

## Experience bullets
Format: **Action verb → what → how/with what → measurable outcome.**
- ✅ "Cut deploy time from 45 to 8 minutes by moving releases to GitOps pipelines."
- ❌ "Responsible for deployments."
- 3–5 bullets per role; most recent role gets the most space; omit roles older than ~10–12 years or compress to one line.
- Bold at most one key phrase per bullet. Use real numbers only; mark estimates as "~".

## Projects
Each card: type tag → title → 2–3 line problem/approach/outcome → ≤ 5 tech tags → links (repo, live demo, write-up). If a project is private/employer-owned, describe the pattern, not confidential details.

## Skills
Group by category, ordered by relevance to target roles. List what you'd be comfortable being interviewed on. No percentages or star ratings.

## Credentials
Name, issuer, year, and a verification link where available. Mark expired items as expired or omit.

## Contact
Preferred channel first. One-line expectation ("I reply within 2 business days"). Provide both `mailto:` and copy-to-clipboard if desired.

## Microcopy
- Buttons: verb-first ("Download résumé", "View project", "Get in touch").
- Link text is meaningful out of context (never "click here").
- Alt text describes content/function, ≤ 125 chars.
- Dates: `Mon YYYY – Mon YYYY` / `Present`, wrapped in `<time datetime="YYYY-MM">`.
- Page title ≤ 60 chars, meta description 120–160 chars.

## Privacy
Leave out home address, date of birth, phone number (exception: the owner asked for it in the PDF header only, via `person.phone`), and employer-confidential details.

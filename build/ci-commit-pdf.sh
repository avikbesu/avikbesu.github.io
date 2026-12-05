#!/usr/bin/env bash
# Commits the freshly rendered résumé PDF to the branch this workflow run is on — safely, even when
# other runs push to the same branch at the same time (e.g. two quick pushes → two runs, one bot commit).
#
#   • tip == the commit this run built      → commit as usual
#   • tip only differs by assets/resume/*   → another run already refreshed the PDF: re-sync to the tip and
#                                             re-render, so a PDF that is already correct is NOT committed again
#   • tip has any other newer change        → a newer run owns the PDF now: skip ("superseded")
#   • push rejected (lost a race)           → start over, up to 3 attempts
#
# Writes `state` (committed | unchanged | superseded) and `sha` to $GITHUB_OUTPUT.
# Env: GITHUB_REF_NAME (branch). Optional: PDF_RENDER_CMD (default: node build/build.mjs --pdf-only).
set -euo pipefail

BRANCH="${GITHUB_REF_NAME:?GITHUB_REF_NAME is required}"
RENDER="${PDF_RENDER_CMD:-node build/build.mjs --pdf-only}"
OUT="${GITHUB_OUTPUT:-/dev/null}"
BUILT_SHA="$(git rev-parse HEAD)"

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

finish() { echo "state=$1" >> "$OUT"; [ -z "${2:-}" ] || echo "sha=$2" >> "$OUT"; echo "PDF: $1 ${2:-}"; exit 0; }

for attempt in 1 2 3; do
  git fetch --quiet origin "$BRANCH"
  TIP="$(git rev-parse FETCH_HEAD)"

  if [ "$TIP" != "$(git rev-parse HEAD)" ]; then
    if git diff --name-only "$BUILT_SHA" "$TIP" | grep -qv '^assets/resume/'; then
      echo "Branch has newer source changes than this run ($BUILT_SHA → ${TIP:0:7}); the newer run will refresh the PDF."
      finish superseded
    fi
    echo "Branch moved by PDF-only commits; re-syncing to ${TIP:0:7} and re-checking the PDF."
    git reset --hard --quiet "$TIP"
    bash -c "$RENDER"
  fi

  git add assets/resume/*.pdf
  if git diff --cached --quiet; then
    finish unchanged
  fi

  git commit --quiet -m "chore(resume): regenerate PDF from resume.yaml [skip ci]"
  if git push --quiet origin "HEAD:$BRANCH"; then
    finish committed "$(git rev-parse --short HEAD)"
  fi

  echo "Push rejected (attempt $attempt/3); another run pushed first. Retrying."
  git reset --hard --quiet "$BUILT_SHA"
  bash -c "$RENDER"
done

echo "::error title=PDF commit failed::Could not push the résumé PDF to $BRANCH after 3 attempts (branch protection, or constant concurrent pushes)."
exit 1

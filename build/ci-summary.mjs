#!/usr/bin/env node
/**
 * Final stage of the workflow: renders a compact run summary into the GitHub Actions job-summary page.
 *
 *  - one row per stage (completed / skipped / failed) with duration and a one-line outcome
 *  - a collapsible step-by-step breakdown per stage
 *  - the failure message of every failed stage (taken from the build's ::error:: annotation)
 *
 * Reads real job/step results from the Actions API, so it needs `actions: read` and `checks: read`.
 * Env (set by the workflow): GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT,
 * GITHUB_STEP_SUMMARY, NEEDS (toJSON(needs)), EVENT, REF_NAME, DEFAULT_BRANCH, SHA, RUN_NUMBER, SERVER_URL.
 * No dependencies; Node 20+.
 */
import fs from "node:fs";

const env = process.env;
const needs = JSON.parse(env.NEEDS ?? "{}");
const repo = env.GITHUB_REPOSITORY;
const runUrl = `${env.SERVER_URL ?? "https://github.com"}/${repo}/actions/runs/${env.GITHUB_RUN_ID}`;

// `name` must match the job names in .github/workflows/deploy.yml.
const STAGES = [
  { key: "validate", name: "1 · Validate resume.yaml", skipNote: "Did not run" },
  { key: "pdf", name: "2a · Résumé PDF", skipNote: "Blocked: validation did not pass" },
  { key: "site", name: "2b · Generate website", skipNote: "Blocked: validation did not pass" },
  {
    key: "publish",
    name: "2c · Publish to GitHub Pages",
    skipNote: env.EVENT === "pull_request" || env.REF_NAME !== env.DEFAULT_BRANCH
      ? `Publishes from the default branch (\`${env.DEFAULT_BRANCH}\`) only; this run is a preview build`
      : "Blocked: an earlier stage did not pass",
  },
  {
    key: "verify",
    name: "2d · Verify live site",
    skipNote: env.EVENT === "pull_request" || env.REF_NAME !== env.DEFAULT_BRANCH
      ? "Runs only after publishing (this run is a preview build)"
      : "Blocked: publishing did not complete",
  },
];

const ICON = { success: "✅", failure: "❌", skipped: "⏭️", cancelled: "🚫", timed_out: "⏱️" };
const LABEL = { success: "Completed", failure: "Failed", skipped: "Skipped", cancelled: "Cancelled", timed_out: "Timed out" };
const icon = (c) => ICON[c] ?? "⏳";
const label = (c) => LABEL[c] ?? "Running";

async function api(path) {
  const res = await fetch(`https://api.github.com/${path}`, {
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${path}`);
  return res.json();
}

const seconds = (job) =>
  job.started_at && job.completed_at ? Math.max(0, Math.round((Date.parse(job.completed_at) - Date.parse(job.started_at)) / 1000)) : null;
const fmt = (s) => (s == null ? "–" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);
const cell = (t) => String(t).replace(/\|/g, "\\|").replace(/\n/g, " ");
const NOISE = /^(Set up job|Complete job|Post )/;

/** Short outcome text per stage, from the job outputs the workflow passes in via `needs`. */
function outcome(stage, result) {
  const out = needs[stage.key]?.outputs ?? {};
  if (result === "skipped") return stage.skipNote;
  if (result !== "success") return "See failure details below";
  switch (stage.key) {
    case "validate":
      return out.report || "Structure valid";
    case "pdf": {
      const info = out.pdf_info ? `${out.pdf_info} · ` : "";
      if (out.commit_state === "committed") return `${info}committed \`${out.commit_sha}\` to \`${env.REF_NAME}\``;
      if (out.commit_state === "superseded") return `${info}a newer commit on \`${env.REF_NAME}\` owns the PDF refresh`;
      if (out.commit_state === "unchanged") return `${info}already up to date in \`assets/resume/\``;
      return `${info}built (not committed for pull requests)`;
    }
    case "site":
      return out.pdf_info ? `Site, PDF (${out.pdf_info}) and share images built` : "Site built";
    case "publish":
      return out.page_url ? `[${out.page_url}](${out.page_url})` : "Deployed";
    case "verify":
      return out.report || "Live site is up";
  }
}

async function failureMessage(job) {
  const step = job.steps?.find((s) => s.conclusion === "failure");
  let message = "";
  try {
    const { annotations = [] } = await api(`repos/${repo}/check-runs/${job.id}/annotations?per_page=50`);
    const specific = annotations.filter((a) => a.annotation_level === "failure" && !/^Process completed with exit code/.test(a.message));
    message = (specific[0] ?? annotations.find((a) => a.annotation_level === "failure"))?.message ?? "";
  } catch {
    /* annotations are best-effort */
  }
  return { step: step?.name ?? "(job)", message: message || "No error message was captured. Open the job log for details." };
}

async function main() {
  const { jobs } = await api(`repos/${repo}/actions/runs/${env.GITHUB_RUN_ID}/attempts/${env.GITHUB_RUN_ATTEMPT}/jobs?per_page=100`);
  const byName = new Map(jobs.map((j) => [j.name, j]));

  const rows = [];
  const details = [];
  const failures = [];
  for (const stage of STAGES) {
    const job = byName.get(stage.name);
    const result = needs[stage.key]?.result ?? job?.conclusion ?? "skipped";
    rows.push(`| ${icon(result)} | **${stage.name}** | ${label(result)} | ${fmt(job && result !== "skipped" ? seconds(job) : null)} | ${cell(outcome(stage, result))} |`);

    const steps = (job?.steps ?? []).filter((s) => !NOISE.test(s.name));
    if (steps.length) {
      const lines = steps.map((s) => `| ${icon(s.conclusion)} | ${cell(s.name)} | ${label(s.conclusion)} |`);
      details.push(
        `<details${result === "failure" ? " open" : ""}><summary>${icon(result)} ${stage.name} — ${steps.length} steps</summary>\n\n| | Step | Result |\n|:-:|---|---|\n${lines.join("\n")}\n\n</details>`,
      );
    }
    if (result === "failure" && job) failures.push({ stage, ...(await failureMessage(job)) });
  }

  const results = STAGES.map((s) => needs[s.key]?.result);
  const failed = results.some((r) => r === "failure" || r === "timed_out");
  const cancelled = !failed && results.some((r) => r === "cancelled");
  const headline = failed ? "❌ Pipeline failed" : cancelled ? "🚫 Pipeline cancelled" : "✅ Pipeline succeeded";
  const counts = (r) => results.filter((x) => x === r).length;

  const md = [
    `# ${headline}`,
    "",
    `\`resume.yaml\` → validate → **PDF** ∥ **website** → publish → verify · branch \`${env.REF_NAME}\` · commit \`${(env.SHA ?? "").slice(0, 7)}\` · [run #${env.RUN_NUMBER}](${runUrl})`,
    "",
    `**${counts("success")}** completed · **${counts("skipped")}** skipped · **${counts("failure") + counts("timed_out")}** failed${counts("cancelled") ? ` · **${counts("cancelled")}** cancelled` : ""}`,
    "",
    "| | Stage | Result | Time | Outcome |",
    "|:-:|---|---|--:|---|",
    ...rows,
    "",
  ];

  if (failures.length) {
    md.push("## ❌ What went wrong", "");
    for (const f of failures) {
      md.push(`**${f.stage.name}** › failed at step *${f.step}*`, "", "```text", f.message.slice(0, 1800), "```", "");
    }
    md.push("Fix `resume.yaml` (or the failing step), push again, or re-run the workflow.", "");
  }

  md.push("## Step details", "", ...details, "");
  const text = md.join("\n");
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, text);
  else console.log(text);
}

main().catch((err) => {
  // Never fail the run because the summary could not be drawn.
  const note = `## ⚠️ Summary unavailable\n\n${err.message}\n\n[Open the run](${runUrl})\n`;
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, note);
  else console.error(note);
});

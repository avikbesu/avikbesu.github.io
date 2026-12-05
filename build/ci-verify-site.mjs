#!/usr/bin/env node
/**
 * Pipeline stage 2d: is the published site really up and serving *this* build?
 *
 * Fetches the live site and checks (all must pass, retried while GitHub Pages / its CDN propagates):
 *   - the home page answers 200 as HTML, has a <title> and an <h1>, and carries this run's build id
 *   - every local asset the page references (CSS, JS, font, icon sprite, favicon, share image) answers 200
 *   - the résumé PDF answers 200 as a real PDF (starts with "%PDF", not an HTML error page)
 *   - robots.txt and sitemap.xml are served; an unknown path returns a real 404 page
 *
 * Env: SITE_URL (required), EXPECT_SHA (optional build commit to wait for),
 *      TIMEOUT_SECONDS (default 300), INTERVAL_SECONDS (default 15).
 * Writes `report` to $GITHUB_OUTPUT and an ::error:: annotation listing failures. Node 20+, no dependencies.
 */
import fs from "node:fs";

const SITE = (process.env.SITE_URL ?? "").replace(/\/?$/, "/");
const EXPECT = (process.env.EXPECT_SHA ?? "").slice(0, 7);
const TIMEOUT = Number(process.env.TIMEOUT_SECONDS ?? 300) * 1000;
const INTERVAL = Number(process.env.INTERVAL_SECONDS ?? 15) * 1000;
if (!process.env.SITE_URL) {
  console.error("SITE_URL is required");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const setOutput = (k, v) => process.env.GITHUB_OUTPUT && fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);

async function get(url, { text = true } = {}) {
  const res = await fetch(url, { redirect: "follow", headers: { "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(20000) });
  const type = res.headers.get("content-type") ?? "";
  if (text) return { status: res.status, type, body: await res.text(), bytes: 0 };
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, type, body: buf.subarray(0, 8).toString("latin1"), bytes: buf.length };
}

/** One full pass. Returns { passed, failed: [message] }. */
async function runChecks() {
  const results = [];
  const check = async (name, fn) => {
    try {
      const problem = await fn();
      results.push({ name, ok: !problem, problem });
    } catch (err) {
      results.push({ name, ok: false, problem: err.cause?.code ?? err.message });
    }
  };

  const home = await get(SITE).catch((err) => ({ status: 0, type: "", body: "", error: err.cause?.code ?? err.message }));
  await check("Home page responds 200 as HTML", () =>
    home.status === 200 && home.type.includes("text/html") ? "" : `${SITE} → ${home.status || home.error} ${home.type}`.trim());
  await check("Home page has a title and a heading", () =>
    /<title>[^<]+<\/title>/.test(home.body) && /<h1[\s>]/.test(home.body) ? "" : "missing <title> or <h1>");
  if (EXPECT) {
    await check(`Live site is build ${EXPECT}`, () => {
      const m = home.body.match(/Build: ([0-9a-f]{7}|local)/);
      return m?.[1] === EXPECT ? "" : `serving build ${m?.[1] ?? "unknown"} (waiting for ${EXPECT})`;
    });
  }

  // Local assets referenced by the page (strip ?v= and #fragment), plus the absolute og:image.
  const refs = new Set();
  for (const m of home.body.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const ref = m[1];
    if (/^(#|mailto:|tel:|https?:|data:|javascript:)/.test(ref)) continue;
    refs.add(ref.split("#")[0].split("?")[0]);
  }
  refs.delete("");
  const pdfRefs = [...refs].filter((r) => r.endsWith(".pdf"));
  for (const ref of [...refs].filter((r) => !r.endsWith(".pdf") && !r.endsWith("/"))) {
    await check(`Asset ${ref}`, async () => {
      const r = await get(new URL(ref, SITE), { text: false });
      return r.status === 200 && r.bytes > 0 ? "" : `${ref} → ${r.status}`;
    });
  }
  const og = home.body.match(/property="og:image"\s+content="([^"]+)"/)?.[1];
  if (og) {
    await check("Share image (og:image)", async () => {
      const r = await get(new URL(og, SITE), { text: false });
      return r.status === 200 && r.type.startsWith("image/") ? "" : `${og} → ${r.status} ${r.type}`;
    });
  }

  for (const pdf of pdfRefs) {
    await check(`Résumé PDF ${pdf}`, async () => {
      const r = await get(new URL(pdf, SITE), { text: false });
      if (r.status !== 200) return `${pdf} → ${r.status}`;
      if (!r.body.startsWith("%PDF")) return `${pdf} is not a PDF (${r.type})`;
      return r.bytes < 20_000 ? `${pdf} is suspiciously small (${r.bytes} B)` : "";
    });
  }
  await check("robots.txt", async () => {
    const r = await get(new URL("robots.txt", SITE));
    return r.status === 200 && /sitemap/i.test(r.body) ? "" : `robots.txt → ${r.status}`;
  });
  await check("sitemap.xml", async () => {
    const r = await get(new URL("sitemap.xml", SITE));
    return r.status === 200 && r.body.includes("<urlset") ? "" : `sitemap.xml → ${r.status}`;
  });
  await check("Unknown path returns the 404 page", async () => {
    const r = await get(new URL(`__not-found-${Date.now()}`, SITE));
    return r.status === 404 && /not found/i.test(r.body) ? "" : `got ${r.status}`;
  });

  return results;
}

const started = Date.now();
let attempt = 0;
let results;
do {
  attempt += 1;
  results = await runChecks();
  const failed = results.filter((r) => !r.ok);
  console.log(`Attempt ${attempt}: ${results.length - failed.length}/${results.length} checks passed`);
  for (const f of failed) console.log(`  ✗ ${f.name}: ${f.problem}`);
  if (!failed.length) break;
  if (Date.now() - started + INTERVAL > TIMEOUT) break;
  console.log(`  …not ready yet (Pages can take a minute to propagate); retrying in ${INTERVAL / 1000}s`);
  await sleep(INTERVAL);
} while (true);

const failed = results.filter((r) => !r.ok);
const seconds = Math.round((Date.now() - started) / 1000);
if (!failed.length) {
  for (const r of results) console.log(`  ✓ ${r.name}`);
  setOutput("report", `${results.length}/${results.length} checks passed${EXPECT ? ` · build ${EXPECT} live` : ""}`);
  console.log(`\n✔ ${SITE} is up (${seconds}s)`);
} else {
  setOutput("report", `${results.length - failed.length}/${results.length} checks passed`);
  const msg = `${SITE} is not healthy after ${seconds}s:\n` + failed.map((f) => `- ${f.name}: ${f.problem}`).join("\n");
  console.error(`\n${msg}`);
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=Live site check failed::${msg.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A")}`);
  process.exit(1);
}

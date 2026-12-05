// Regenerates assets/resume/avik-mandal-de-ai-se.pdf from .claude/resume/resume.html
// Usage (from the repo root):  node .claude/resume/build-pdf.js
// Needs Playwright (`require('playwright')`) and Chromium; nothing is added to the repo's dependencies.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const out = path.join(root, 'assets', 'resume', 'avik-mandal-de-ai-se.pdf');

// Serve the repo over http so the @font-face file loads reliably.
const types = { '.html': 'text/html', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`http://localhost:${port}/.claude/resume/resume.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
  await browser.close();
  server.close();
  console.log('wrote', out);
});

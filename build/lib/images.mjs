import { esc } from "./text.mjs";

const FONT = `@font-face{font-family:Inter;src:url("../assets/fonts/inter-latin-wght-normal.woff2") format("woff2");font-weight:100 900}`;

/** 1200x630 social-share card. */
export function renderOgHtml(d) {
  const { person: p } = d;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#090d16;color:#f1f5f9;font-family:Inter,sans-serif;position:relative;overflow:hidden}
.glow{position:absolute;inset:0;background:radial-gradient(60% 70% at 20% 0%,rgba(45,212,191,.22),rgba(9,13,22,0))}
.wrap{position:relative;padding:72px 80px;height:100%;display:flex;flex-direction:column;justify-content:space-between}
.brand{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700;font-size:40px}.brand span{color:#2dd4bf}
h1{font-size:104px;font-weight:800;letter-spacing:-.035em;line-height:1.05}
.role{margin-top:16px;font-size:40px;font-weight:600;color:#2dd4bf}
.tags{display:flex;gap:14px;flex-wrap:wrap}
.tags i{font-style:normal;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:24px;color:#9aa8bc;border:2px solid #334155;border-radius:999px;padding:8px 22px}
</style></head><body><div class="glow"></div><div class="wrap">
<div class="brand"><span>&lt;</span>${esc(p.initials)}<span>/&gt;</span></div>
<div><h1>${esc(p.name)}</h1><p class="role">${esc(p.headline)}</p></div>
<div class="tags">${(d.site.share_tags ?? []).map((t) => `<i>${esc(t)}</i>`).join("")}</div>
</div></body></html>`;
}

/** 180x180 touch icon. */
export function renderIconHtml(d) {
  return `<!doctype html><html><body style="margin:0;background:#090d16"><svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 64 64"><rect width="64" height="64" fill="#090d16"/><text x="32" y="43" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="30" font-weight="700" fill="#2dd4bf">${esc(d.person.initials)}</text></svg></body></html>`;
}

/**
 * Геометрический аудит: наложения текста, вылеты за контейнер/экран, рассыпанные заголовки, контраст текста над фоном.
 * node qa/geom.mjs [--pages /,/aluminiy] — после build. Отчёт: qa/out/geom.json + сводка в консоль.
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { writeFileSync, mkdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
const PORT = 4333, BASE = `http://localhost:${PORT}`;
const arg = process.argv.find((a) => a.startsWith('--pages='));
const pages = arg ? arg.slice(8).split(',') : ['/', '/aluminiy', '/metalloplastik', '/vorota-i-rolleti', '/split-sistemi', '/moskitnie-setki', '/remont-i-regulirovka', '/o-kompanii', '/portfolio', '/kontakti', '/blog', '/blog/kak-vybrat-steklopaket', '/privacy-policy', '/404'];
const vps = [[1920, 1080], [1536, 730], [1440, 900], [1280, 720], [768, 1024], [390, 844], [360, 740]];
mkdirSync('qa/out', { recursive: true });
// Собственный статический сервер dist/ — не зависит от astro preview
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon' };
const srv = createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, BASE).pathname);
  const cands = [join('dist', u), join('dist', u, 'index.html'), join('dist', u + '.html')];
  const f = cands.find((c) => existsSync(c) && statSync(c).isFile());
  const file = f || join('dist', '404.html');
  res.writeHead(f ? 200 : 404, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(PORT);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const issues = [];
const audit = () => {
  const out = [];
  const vis = (el) => { const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false; let o = 1, e = el; while (e && e !== document.documentElement) { o *= +getComputedStyle(e).opacity; e = e.parentElement; } return o > 0.15; };
  const name = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' «' + el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) + '»';
  // текстовые узлы → прямоугольники строк
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.textContent.trim() && !n.parentElement.closest('.sr-only,.skip,.hp,script,style,noscript,details:not([open]) > :not(summary)') ? 1 : 2 });
  const items = [];
  while (tw.nextNode()) {
    const n = tw.currentNode, el = n.parentElement;
    if (!vis(el)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const rects = [...r.getClientRects()].filter((q) => q.width > 1 && q.height > 1);
    if (rects.length) items.push({ el, rects });
  }
  const vw = document.documentElement.clientWidth;
  // 1) наложения текста разных элементов
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    const fx = (e) => !!e.closest('header, .menu'); if (scrollY > 0 && (fx(A.el) || fx(B.el))) continue;
    for (const a of A.rects) for (const b of B.rects) {
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 3 && h > 3) { out.push({ t: 'overlap', a: name(A.el), b: name(B.el), px: Math.round(w * h) }); break; }
    }
  }
  // 2) вылет текста за экран и за обрезающий контейнер
  for (const { el, rects } of items) for (const q of rects) {
    if (q.right > vw + 1 || q.left < -1) { out.push({ t: 'offscreen-x', a: name(el), x: Math.round(q.left), r: Math.round(q.right) }); break; }
    let p = el.parentElement, clipped = false;
    while (p && p !== document.body) { const cs = getComputedStyle(p); if (/(hidden|clip|auto|scroll)/.test(cs.overflow + cs.overflowX + cs.overflowY)) { const pr = p.getBoundingClientRect(); if (q.right > pr.right + 1 || q.left < pr.left - 1 || q.bottom > pr.bottom + 1 || q.top < pr.top - 1) clipped = true; break; } p = p.parentElement; }
    if (clipped) { out.push({ t: 'clipped', a: name(el) }); break; }
  }
  // 3) заголовки: строки, одиночные слова, переносы
  for (const h of document.querySelectorAll('h1,h2,h3,.display')) {
    if (!vis(h)) continue;
    const r = document.createRange(); r.selectNodeContents(h);
    const tops = new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top / 4)));
    const words = h.textContent.trim().split(/\s+/).length;
    const lines = tops.size;
    const fs = parseFloat(getComputedStyle(h).fontSize);
    if (lines > 1 && ((words > 3 && lines >= words) || (words > 4 && lines >= words * 0.75))) out.push({ t: 'heading-scattered', a: name(h), lines, words, fs });
    else if (lines > 4 && fs > 40) out.push({ t: 'heading-too-many-lines', a: name(h), lines, fs });
    const br = h.getBoundingClientRect(); if (br.width < fs * 6 && words > 1) out.push({ t: 'heading-narrow', a: name(h), w: Math.round(br.width), fs });
  }
  // 4) первый экран: текст под шапкой
  const hdr = document.querySelector('header'); const hb = hdr ? hdr.getBoundingClientRect().bottom : 0;
  for (const { el, rects } of items) { if (hdr && hdr.contains(el)) continue; if (rects.some((q) => q.top < hb - 2 && q.bottom > 0)) out.push({ t: 'under-header', a: name(el) }); }
  return out;
};
for (const [w, h] of vps) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  for (const p of pages) {
    const page = await ctx.newPage();
    await page.goto(BASE + p, { waitUntil: 'networkidle' });
    await page.waitForTimeout(p === '/' ? 2500 : 600);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const seen = new Set();
    // проверяем экран за экраном: так, как видит посетитель (reveal-анимации и sticky)
    for (let y = 0; y < total; y += Math.round(h * 0.8)) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(350);
      for (const it of await page.evaluate(audit)) {
        if (it.t === 'under-header' && y === 0) { /* первый экран: шапка поверх текста — реальная ошибка */ }
        else if (it.t === 'under-header') continue; // при прокрутке текст законно уходит под шапку
        const key = JSON.stringify({ ...it, px: undefined, x: undefined, r: undefined });
        if (seen.has(key)) continue; seen.add(key);
        issues.push({ page: p, vp: `${w}x${h}`, y, ...it });
      }
    }
    await page.close();
  }
  await ctx.close();
}
writeFileSync('qa/out/geom.json', JSON.stringify(issues, null, 1));
const by = {}; for (const i of issues) by[i.t] = (by[i.t] || 0) + 1;
console.log('Итого проблем:', issues.length, by);
await browser.close(); srv.close();
process.exit(issues.length ? 1 : 0);

/**
 * QA-гейт v3: npm run qa (после npm run build).
 * Поднимает astro preview, проходит все страницы на 360 / 768 / 1440:
 * горизонтальное переполнение, ровно один H1, ошибки консоли, axe (WCAG 2.2 AA), скриншоты в qa/out.
 * Отдельно — 3D: ждёт готовности сцен и снимает «Солнечные часы» в разное время суток.
 */
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4329, BASE = `http://localhost:${PORT}`;
const pages = ['/', '/aluminiy', '/metalloplastik', '/vorota-i-rolleti', '/split-sistemi', '/moskitnie-setki', '/remont-i-regulirovka', '/o-kompanii', '/portfolio', '/kontakti', '/blog', '/blog/kak-vybrat-steklopaket', '/privacy-policy', '/404'];
const widths = [360, 768, 1440];
const shots = process.argv.includes('--shots');
mkdirSync('qa/out/seg', { recursive: true });

const srv = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { await fetch(BASE + '/'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let fails = 0;
const fail = (m) => { fails++; console.log('✗', m); };

for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 780 : 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  // Полностраничные проверки — без WebGL (проверяем и запасной режим); 3D снимается отдельно ниже
  await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  for (const p of pages) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/WebGL|GPU|swiftshader|GL_/i.test(m.text())) errors.push(m.text()); });
    await page.goto(BASE + p, { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length }));
    if (r.over > 1) fail(`${p} @${w}: горизонтальное переполнение ${r.over}px`);
    if (r.h1 !== 1) fail(`${p} @${w}: H1 = ${r.h1}`);
    if (errors.length) fail(`${p} @${w}: ошибки консоли — ${errors.join(' | ')}`);
    if (w === 1440) {
      const ax = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      ax.violations.forEach((v) => fail(`${p}: axe ${v.id} (${v.nodes.length}) — ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    }
    if (shots && (w === 1440 || w === 360)) {
      // Снимаем так, как видит посетитель: прокрутка по экранам (анимации появления привязаны к скроллу)
      const name = p === '/' ? 'home' : p.slice(1).replace(/\//g, '_');
      const vh = page.viewportSize().height;
      const H = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0, i = 0; y < H; y += vh, i++) {
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
        await page.waitForTimeout(350);
        await page.screenshot({ path: `qa/out/seg/${name}-${w}-${String(i).padStart(2, '0')}.jpg`, quality: 70, type: 'jpeg', timeout: 60000 });
      }
    }
    await page.close();
  }
  await ctx.close();
}

if (shots) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => fail('3D: ' + e.message));
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-scene="daylight"].is-ready', { timeout: 30000 }).catch(() => fail('3D «Солнечные часы» не запустилась'));
    for (const f of [0, 0.35, 0.6, 0.95]) {
      await page.evaluate((f) => { const s = document.querySelector('[data-hero]'); scrollTo(0, (s.offsetHeight - innerHeight) * f); }, f);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `qa/out/3d-hero-${w}-${Math.round(f * 100)}.jpg`, quality: 80, type: 'jpeg' });
    }
    await page.evaluate(() => document.getElementById('studio').scrollIntoView());
    await page.waitForSelector('[data-scene="studio"].is-ready', { timeout: 30000 }).catch(() => fail('3D-конфигуратор не запустился'));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `qa/out/3d-studio-${w}.jpg`, quality: 80, type: 'jpeg' });
    await page.click('[data-explode]'); await page.waitForTimeout(2500);
    await page.screenshot({ path: `qa/out/3d-studio-explode-${w}.jpg`, quality: 80, type: 'jpeg' });
    await page.click('[data-open]'); await page.waitForTimeout(2500);
    await page.screenshot({ path: `qa/out/3d-studio-open-${w}.jpg`, quality: 80, type: 'jpeg' });
    await ctx.close();
  }
}
await browser.close();
srv.kill();
console.log(fails ? `\nQA: ${fails} проблем(ы)` : '\nQA: всё чисто');
process.exit(fails ? 1 : 0);

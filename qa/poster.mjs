/** Постер первого экрана = первый кадр 3D-сцены (без интерфейса). Запуск: node qa/poster.mjs после build. */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const srv = spawn('npx', ['astro', 'preview', '--port', '4331'], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { await fetch('http://localhost:4331/'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto('http://localhost:4331/', { waitUntil: 'networkidle' });
await p.waitForSelector('[data-scene="daylight"].is-ready', { timeout: 60000 });
await p.addStyleTag({ content: '.hdr,.hero__copy,.hero__bar,.hero__shade,.hero__second,.hero__poster{display:none!important}' });
await p.waitForTimeout(3000);
await p.screenshot({ path: 'src/assets/img/hero-poster.jpg', type: 'jpeg', quality: 88 });
await b.close(); srv.kill();

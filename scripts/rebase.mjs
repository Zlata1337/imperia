// Пост-обработка сборки для превью в подпапке (GitHub Pages: /imperia/).
// 1) Префиксует корневые ссылки href="/..." / src="/..." / url=/... базовым путём.
// 2) Добавляет noindex — превью не должно конкурировать в поиске с основным доменом.
// Для продакшена на своём домене этот скрипт НЕ запускается.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
if (!base) { console.log('rebase: BASE_PATH not set — skip'); process.exit(0); }

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else yield p;
  }
}
const fix = (attr, quote) => new RegExp(`${attr}=${quote}/(?!/|${base.slice(1)}/|${base.slice(1)}${quote})`, 'g');
let n = 0;
for await (const f of walk('dist')) {
  if (!f.endsWith('.html')) continue;
  let h = await readFile(f, 'utf8'); const before = h;
  for (const a of ['href', 'src', 'action', 'srcset', 'poster']) h = h.replace(fix(a, '"'), `${a}="${base}/`);
  h = h.replace(/(content="\d+;\s*url=)\/(?!\/)(?!imperia\/)/gi, `$1${base}/`);
  if (!h.includes('name="robots"')) h = h.replace('<head>', '<head><meta name="robots" content="noindex, nofollow">');
  if (h !== before) { await writeFile(f, h); n++; }
}
console.log(`rebase: ${n} html files prefixed with ${base}`);

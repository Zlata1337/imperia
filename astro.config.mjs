// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Старые адреса статей Tilda → новые адреса журнала (сохраняем SEO)
const redirects = {
  '/tpost/szdrodlhk1-garmoniya-tsveta-kak-vibrat-idealnuyu-ts': '/blog/garmoniya-tsveta',
  '/tpost/tre7yxsx11-istoriya-sozdaniya-alyuminievogo-profily': '/blog/istoriya-alyuminievogo-profilya',
  '/tpost/lcthp2l8u1-istoriya-sozdaniya-pvh-okon': '/blog/istoriya-pvh-okon',
  '/tpost/h6xys2eyf1-zachem-nuzhna-protivovzlomnaya-furnitura': '/blog/protivovzlomnaya-furnitura',
  '/tpost/a80mu62k91-kak-pravilno-vibrat-steklopaket-dlya-pol': '/blog/kak-vybrat-steklopaket',
  '/tpost/brdv69plu1-obnovili-dizain-saita': '/blog',
};

// Превью на GitHub Pages собирается с BASE_PATH=/imperia (см. .github/workflows/pages.yml).
// Продакшен (свой домен) — без переменных: site = imperia-kuban.ru, base = '/'.
const base = process.env.BASE_PATH || '/';
const site = process.env.SITE_URL || 'https://imperia-kuban.ru';

export default defineConfig({
  site,
  base,
  integrations: [sitemap()],
  redirects,
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Чистые адреса без слеша, как на старом сайте: /aluminiy (а не /aluminiy/) — сохраняем SEO.
  trailingSlash: 'never',
  build: { inlineStylesheets: 'auto', format: 'file' },
  vite: { plugins: [tailwindcss()] },
});

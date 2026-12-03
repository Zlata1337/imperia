# 04 — Пайплайн, качество, деплой

## Стек
Astro 7 (статическая генерация, 0 KB JS по умолчанию, острова) · Vite 8 · TypeScript · Tailwind CSS 4 · GSAP 3.15 + ScrollTrigger · Lenis ·
`astro:assets` + sharp (AVIF/WebP, адаптивные `srcset`) · Inter Variable (self-hosted, Fontsource) · `@astrojs/sitemap` · нативные View Transitions.

## Команды
```bash
nvm use            # Node 26 LTS (>= 22.23)
npm ci
npm run dev        # http://localhost:4321
npm run build      # статический сайт в dist/
npm run preview
```

## Git-процесс
- Ветка `main` — всегда собирается. Каждый шаг — отдельный коммит (Conventional Commits).
- Перед коммитом: `npm run build` без ошибок.
- После шага — обновить `CHANGELOG.md` и `docs/ROADMAP.md`.

## Бюджеты производительности
| Метрика | Цель |
|---|---|
| Lighthouse Performance / A11y / Best Practices / SEO | ≥ 95 |
| LCP (4G, мобильный) | < 1.8 s |
| CLS | < 0.05 |
| INP | < 150 ms |
| JS на страницу (gzip) | ≤ 90 KB |
| Шрифты | 1 вариативный файл на подмножество, `font-display: swap` |
| Изображения | AVIF → WebP → JPEG, `loading="lazy"` кроме LCP |

## Чек-лист качества страницы
- [ ] 360 / 390 / 768 / 1024 / 1280 / 1440 / 1920 px — без горизонтального скролла, без «прыжков».
- [ ] Клавиатурная навигация, видимый фокус, `alt` у изображений, контраст AA.
- [ ] `prefers-reduced-motion` — контент виден без анимаций.
- [ ] Заголовки H1–H3 по иерархии, `title` и `description` уникальны.
- [ ] Ссылки-телефоны `tel:`, почта `mailto:`.

## Деплой
Статический `dist/` подходит для Vercel / Netlify / Cloudflare Pages / любого хостинга (nginx).
1. Подключить репозиторий к Vercel или Netlify (Framework: Astro, build: `npm run build`, output: `dist`).
2. Задать `PUBLIC_LEAD_ENDPOINT` (куда отправлять заявки: например, serverless-функция → Telegram-бот / CRM / почта).
3. Перенести домен imperia-kuban.ru (DNS A/CNAME) на хостинг. Старые URL уже совпадают.

## QA-протокол (как проверялось)
1. `npm run build` — без ошибок и предупреждений.
2. Playwright: каждая страница на 360/390/768/1440 — `scrollWidth ≤ innerWidth`, ровно один `<h1>`, нет ошибок в консоли и упавших запросов.
3. Сцена героя: при скролле меняется `transform` створок, контент гаснет, шапка переключает тему.
4. axe-core (`wcag2a, wcag2aa, wcag21aa`) — 0 нарушений.
5. Lighthouse (mobile) — цели: Performance ≥ 95, остальные = 100, CLS = 0.

## Пайплайн v2 (с 4 декабря 2026)

1. **Концепция → правило.** Любое визуальное решение сначала проверяется по `RULES.md` (без AI-слопа) и `docs/06-redesign-v2.md` (принципы и токены).
2. **Экран за экраном.** Секция переводится на v2 целиком: новая разметка и стили в `v2.css`, после чего v1-правила этой секции удаляются из `global.css`.
3. **Сборка и тесты:** `npm test` (API заявок) → `npx astro build`.
4. **QA-гейт** (`qa/v2qa.mjs`, нужны `playwright` и `@axe-core/playwright`): горизонтальный скролл на 360/768/1440 для 9 страниц, геометрия первого экрана (заголовок не переполняется, шрифты загружены), axe = 0. Затем Lighthouse mobile ≥ 95.
5. **Пуш в main** → GitHub Actions: тесты, сборка и деплой превью на GitHub Pages.
6. **Ручной просмотр** на iOS Safari, Android Chrome и десктопном Firefox перед каждым релизом.

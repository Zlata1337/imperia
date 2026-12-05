# Империя Окон — сайт нового поколения

Полный редизайн [imperia-kuban.ru](https://imperia-kuban.ru) — окна, двери, фасады и витражи из алюминия и ПВХ, Краснодар, с 1993 года.
Актуальная версия — **v3 «Дневной свет»** (декабрь 2026): 3D-сцена «Солнечные часы» (прокрутка = время суток, свет и тени в комнате с панорамным окном), 3D-конфигуратор «Окно в руках» (вращение, открывание створок, разбор на слои), сдержанная корпоративная типографика. Подробно — [docs/08-v3-concept.md](docs/08-v3-concept.md).

> 🔎 **Живое превью:** https://zlata1337.github.io/imperia/ (обновляется автоматически при пуше в `main`, закрыто от индексации)
>
> 📜 Сначала прочитайте **[RULES.md](RULES.md)** — главные правила проекта.

| Документ | О чём |
|---|---|
| [RULES.md](RULES.md) | Цель, дизайн-направление, техобязательства, правила работы с репозиторием и бюджетом |
| [docs/01-brand-identity.md](docs/01-brand-identity.md) | Идея бренда, голос, логотип, цвет, типографика, фото |
| [docs/02-design-system.md](docs/02-design-system.md) | Токены, сетка, компоненты, правила движения |
| [docs/03-sitemap-and-content.md](docs/03-sitemap-and-content.md) | Карта сайта, URL, сценарий главной |
| [docs/04-pipeline.md](docs/04-pipeline.md) | Стек, команды, git-процесс, бюджеты скорости, чек-лист, деплой |
| [docs/05-handover.md](docs/05-handover.md) | **Как запустить:** Vercel, домен, заявки в Telegram, чек-лист до запуска |
| [docs/07-audit-2026-12-06.md](docs/07-audit-2026-12-06.md) | Аудит 6 декабря 2026: карта архитектуры, статус v2 по экранам, находки, план |
| [docs/08-v3-concept.md](docs/08-v3-concept.md) | **v3 «Дневной свет»** — исследование трендов 2027, концепция, стек, пайплайн (актуальная версия) |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Что сделано и что дальше |
| [CHANGELOG.md](CHANGELOG.md) | Журнал всех сессий |

> **Дизайн v2 «Конструкция»** — концепция, план и чек-лист: [docs/06-redesign-v2.md](docs/06-redesign-v2.md)

## Стек (v3)
**Astro 7.4** (SSG, острова) · **TypeScript** · **Three.js r187** (WebGL2, процедурная геометрия, грузится лениво) · современный CSS без фреймворка (cascade layers, nesting, container queries, `:has()`, **scroll-driven animations**) ·
нативные **межстраничные View Transitions** · **Speculation Rules** (prerender) · **Lenis** · `astro:assets` + sharp (AVIF/WebP) · **Geologica Variable** (self-hosted) · `@astrojs/sitemap` · Vercel Function → Telegram · Playwright + axe (QA-гейт) · Node 26.
JS ядра — 9 KB gzip; 3D — отдельный ленивый чанк (~144 KB gzip), не блокирует первую отрисовку.

## Быстрый старт
```bash
nvm use        # Node 26 (>= 22.23)
npm ci
npm run dev    # http://localhost:4321
npm run build  # → dist/
```

## Структура
```
src/
  assets/img/          изображения (оптимизируются при сборке); hero-poster.jpg — первый кадр 3D-сцены (npm run poster)
  components/          Header, Footer, LeadForm, Studio (3D-конфигуратор), Partners, PostCard
  content/blog/        статьи журнала (Markdown)
  data/site.ts         контакты, навигация, цифры, этапы, проекты, партнёры
  data/services.ts     контент 6 направлений (единый источник для страниц услуг)
  layouts/Base.astro   <head>, SEO, JSON-LD, Speculation Rules, шапка/подвал
  pages/               главная, [service], о компании, проекты, контакты, журнал, 404, политика
  scripts/core.ts      ядро: Lenis, шапка, меню, проявление, маска телефона, заявка, ленивый запуск 3D
  styles/main.css      дизайн-система v3 (токены, компоненты, секции, анимации, View Transitions)
  three/               window-model.ts (параметрическое окно) · daylight.ts («Солнечные часы») · studio.ts (конфигуратор)
api/lead.ts            Vercel Function: заявка → Telegram (тесты: tests/lead-api.test.ts)
qa/                    qa.mjs (QA-гейт: переполнение, H1, консоль, axe, скриншоты), poster.mjs, stitch.py
```

## Как редактировать контент
- Текст услуги → `src/data/services.ts`. Новая услуга = новый объект в массиве → страница создаётся автоматически.
- Телефоны, адрес, соцсети → `src/data/site.ts`.
- Статья → новый `.md` в `src/content/blog/`.
- Фото → положить в `src/assets/img/` и импортировать в `site.ts`.

## Заявки
На Vercel: `PUBLIC_LEAD_ENDPOINT=/api/lead` → функция `api/lead.ts` пересылает заявку в Telegram (см. [handover](docs/05-handover.md)).
Форма отправляет JSON `{name, phone, services[], object, comment, page}` POST-запросом на `PUBLIC_LEAD_ENDPOINT` (см. `.env.example`).
Если переменная не задана — открывается письмо на orders@imperia-kuban.ru (mailto fallback).

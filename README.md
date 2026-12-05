# Империя Окон — сайт нового поколения

Полный редизайн [imperia-kuban.ru](https://imperia-kuban.ru) — окна, двери, фасады и витражи из алюминия и ПВХ, Краснодар, с 1993 года.
Концепция **«Свет в идеальной форме»**: Apple-подобная типографика, Liquid Glass-интерфейс, смысловые анимации (створка открывается по скроллу).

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

## Стек
**Astro 7** (SSG, 0 KB JS по умолчанию) · **Vite 8** · **TypeScript** · **Tailwind CSS 4** · **GSAP 3.15 + ScrollTrigger** (подгружается лениво только на страницах со сценами) ·
**Lenis** (инерционный скролл) · нативные **View Transitions** · `astro:assets` + sharp (AVIF/WebP) · **Inter Variable** (self-hosted) · `@astrojs/sitemap` · Node 26 LTS.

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
  assets/img/          изображения (оптимизируются при сборке)
  components/          Header, Footer, LeadForm, Partners, PostCard, Logo, Icon
  content/blog/        статьи журнала (Markdown)
  data/site.ts         контакты, навигация, цифры, этапы, проекты
  data/services.ts     контент 6 направлений (единый источник для страниц услуг)
  layouts/Base.astro   <head>, SEO, JSON-LD, шапка/подвал
  pages/               маршруты (URL совпадают со старым сайтом)
  scripts/app.ts       движок интерактива и анимаций
  styles/global.css    дизайн-токены и все стили компонентов
docs/                  правила, бренд, дизайн-система, пайплайн, скриншоты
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

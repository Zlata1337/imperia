/**
 * Ядро сайта (≈ 10 KB gzip): плавный скролл, шапка, меню, проявление контента,
 * маска телефона и отправка заявки, ленивый запуск 3D-сцен.
 */
import Lenis from 'lenis';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Плавный скролл — только если пользователь не просил меньше движения */
let lenis: Lenis | null = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 0.95 });
  const raf = (t: number) => { lenis!.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const url = new URL(a.href);
  if (url.pathname !== location.pathname || !url.hash) return;
  const el = document.querySelector(url.hash); if (!el) return;
  e.preventDefault(); setMenu(false);
  lenis ? lenis.scrollTo(el as HTMLElement, { offset: -72 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  history.replaceState(null, '', url.hash);
}));

/* Шапка: фон после начала прокрутки */
const header = document.querySelector<HTMLElement>('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* Мобильное меню */
const burger = document.querySelector<HTMLButtonElement>('[data-burger]');
const menu = document.querySelector<HTMLElement>('[data-menu]');
function setMenu(open: boolean) {
  if (!burger || !menu) return;
  burger.setAttribute('aria-expanded', String(open));
  menu.toggleAttribute('data-open', open);
  root.classList.toggle('menu-open', open);
  open ? lenis?.stop() : lenis?.start();
}
burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* Проявление: CSS scroll-driven animations, где поддерживается; иначе — IntersectionObserver */
if (!CSS.supports('animation-timeline: view()')) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach((el) => io.observe(el));
}

/* Ленивый запуск 3D: после первой отрисовки и только рядом с экраном */
function webgl() { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } }
const has3d = webgl();
root.classList.toggle('no-webgl', !has3d);
if (has3d) {
  const io3 = new IntersectionObserver((es) => es.forEach(async (e) => {
    if (!e.isIntersecting) return;
    io3.unobserve(e.target);
    const el = e.target as HTMLElement;
    try {
      if (el.dataset.scene === 'daylight') (await import('../three/daylight')).mountDaylight(el);
      if (el.dataset.scene === 'studio') (await import('../three/studio')).mountStudio(el);
    } catch (err) { console.warn('3D недоступно', err); el.classList.add('is-failed'); }
  }), { rootMargin: '400px 0px' });
  const start = () => document.querySelectorAll('[data-scene]').forEach((el) => io3.observe(el));
  'requestIdleCallback' in window ? (window as any).requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 300);
}

/* Конфигуратор → заявка */
document.querySelectorAll<HTMLElement>('[data-scene="studio"]').forEach((st) => {
  const out = st.querySelector<HTMLElement>('[data-summary]');
  let summary = '';
  st.addEventListener('studio:change', (e) => {
    const d = (e as CustomEvent).detail as { material: string; color: string; width: number; height: number; sashes: string[] };
    const names: Record<string, string> = { fixed: 'глухая', 'turn-left': 'поворотная (петли слева)', 'turn-right': 'поворотная (петли справа)', 'tilt-turn': 'поворотно-откидная', slide: 'раздвижная' };
    const color = st.querySelector<HTMLInputElement>(`input[name="color"][value="${d.color}"]`)?.dataset.label ?? d.color;
    summary = `${d.material === 'alu' ? 'Алюминий' : 'ПВХ'} · ${d.width} × ${d.height} мм · ${color} · створки: ${d.sashes.map((s) => names[s]).join(', ')}`;
    if (out) out.textContent = summary;
  });
  st.querySelector('[data-add]')?.addEventListener('click', () => {
    const form = document.querySelector<HTMLFormElement>('[data-lead]'); if (!form) return;
    const material = (st.querySelector<HTMLInputElement>('input[name="material"]:checked')?.value) ?? 'alu';
    const svc = form.querySelector<HTMLInputElement>(`input[name="service"][value="${material === 'alu' ? 'Алюминиевые конструкции' : 'Металлопластиковые окна'}"]`);
    if (svc) svc.checked = true;
    const c = form.querySelector<HTMLTextAreaElement>('textarea[name="comment"]');
    if (c) c.value = `Конфигурация окна: ${summary}` + (c.value ? `\n${c.value}` : '');
    const target = document.getElementById('lead');
    if (target) lenis ? lenis.scrollTo(target, { offset: -72 }) : target.scrollIntoView();
    setTimeout(() => form.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true }), 700);
  });
});

/* Маска телефона: +7 (9xx) xxx-xx-xx; «8 9xx» и вставка целиком работают */
document.querySelectorAll<HTMLInputElement>('input[type="tel"]').forEach((inp) => {
  const fmt = () => {
    let p = inp.value.replace(/\D/g, '');
    if (p.length === 11 && (p[0] === '8' || p[0] === '7')) p = p.slice(1);
    if (p.startsWith('89') || p.startsWith('79')) p = p.slice(1);
    p = p.slice(0, 10);
    let out = '+7';
    if (p.length) out += ' (' + p.slice(0, 3);
    if (p.length >= 3) out += ')';
    if (p.length > 3) out += ' ' + p.slice(3, 6);
    if (p.length > 6) out += '-' + p.slice(6, 8);
    if (p.length > 8) out += '-' + p.slice(8, 10);
    inp.value = out;
  };
  inp.addEventListener('input', fmt);
  inp.addEventListener('focus', () => { if (!inp.value) inp.value = '+7 ('; });
  inp.addEventListener('blur', () => { if (inp.value.replace(/\D/g, '').length <= 1) inp.value = ''; });
});

/* Отправка заявки: PUBLIC_LEAD_ENDPOINT (Vercel → Telegram) или письмо */
document.querySelectorAll<HTMLFormElement>('[data-lead]').forEach((form) => {
  const status = form.querySelector<HTMLElement>('[data-status]');
  const say = (t: string) => { if (status) status.textContent = t; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const phone = form.querySelector<HTMLInputElement>('input[type="tel"]')!;
    phone.setCustomValidity(phone.value.replace(/\D/g, '').length === 11 ? '' : 'Введите номер полностью');
    if (!form.checkValidity()) {
      const bad = form.querySelector<HTMLElement>(':invalid');
      bad?.focus();
      say(bad?.getAttribute('type') === 'checkbox' ? 'Нужно согласие на обработку данных.' : 'Проверьте имя и телефон.');
      return;
    }
    const fd = new FormData(form);
    if (fd.get('website')) return;
    const data = { name: fd.get('name'), phone: fd.get('phone'), services: fd.getAll('service'), object: fd.get('object'), comment: fd.get('comment'), page: location.pathname };
    const endpoint = import.meta.env.PUBLIC_LEAD_ENDPOINT as string | undefined;
    const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    btn.disabled = true; say('Отправляем…');
    try {
      if (endpoint) {
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(String(r.status));
        form.reset(); form.classList.add('is-sent'); say('Спасибо! Перезвоним в рабочее время.');
      } else {
        const body = `Имя: ${data.name}\nТелефон: ${data.phone}\nНаправления: ${(data.services as string[]).join(', ') || '—'}\nОбъект: ${data.object || '—'}\nКомментарий: ${data.comment || '—'}`;
        location.href = `mailto:orders@imperia-kuban.ru?subject=${encodeURIComponent('Заявка с сайта')}&body=${encodeURIComponent(body)}`;
        say('Открываем почту — отправьте письмо, и мы перезвоним.');
      }
    } catch {
      say('Не получилось отправить. Позвоните нам: +7 928 239-54-01.');
    } finally { btn.disabled = false; }
  });
});

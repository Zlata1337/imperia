/**
 * Империя Окон — motion & interaction runtime.
 * Лёгкое ядро (Lenis + IntersectionObserver) на всех страницах,
 * GSAP + ScrollTrigger подгружаются динамически только там, где есть сцены.
 */
import Lenis from 'lenis';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Smooth scroll ---------- */
let lenis: Lenis | null = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
  const raf = (t: number) => { lenis!.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

/* ---------- Header: scrolled state, theme over dark sections ---------- */
const header = document.querySelector<HTMLElement>('[data-header]');
const navEl = header?.querySelector<HTMLElement>('.nav');
const megaPanel = header?.querySelector<HTMLElement>('[data-mega-panel]');
const darkSections = Array.from(document.querySelectorAll<HTMLElement>('[data-dark]'));
const dock = document.querySelector<HTMLElement>('[data-dock]');
const leadEl = document.getElementById('lead');
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = scrollY;
    header?.classList.toggle('is-scrolled', y > 24);
    let dark = false;
    for (const s of darkSections) {
      const r = s.getBoundingClientRect();
      if (r.top <= 40 && r.bottom >= 40) { dark = true; break; }
    }
    header?.classList.toggle('is-dark', dark);
    navEl?.classList.toggle('glass--dark', dark);
    megaPanel?.classList.toggle('glass--dark', dark);
    if (dock) {
      let show = y > innerHeight * 0.85;
      if (leadEl) { const r = leadEl.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) show = false; }
      dock.classList.toggle('is-visible', show && !root.classList.contains('menu-open'));
    }
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll, { passive: true });
onScroll();

/* ---------- Mobile menu ---------- */
const burger = document.querySelector<HTMLButtonElement>('[data-burger]');
function setMenu(open: boolean) {
  root.classList.toggle('menu-open', open);
  burger?.setAttribute('aria-expanded', String(open));
  burger?.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (open) lenis?.stop(); else lenis?.start();
  onScroll();
}
burger?.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
document.querySelectorAll('#mobile-menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---------- In-page anchors (+ CTA → форма на этой странице) ---------- */
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
  if (!a) return;
  const url = new URL(a.href, location.href);
  let hash = url.hash;
  if (a.hasAttribute('data-lead-link') && leadEl) hash = '#lead';
  else if (url.pathname !== location.pathname) return;
  if (!hash) return;
  const target = document.querySelector<HTMLElement>(hash);
  if (!target) return;
  e.preventDefault();
  setMenu(false);
  if (lenis) lenis.scrollTo(target, { offset: -20, duration: 1.4 });
  else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  history.replaceState(null, '', hash);
});

/* ---------- Reveal on view ---------- */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

/* ---------- Glass specular highlight (свет скользит по стеклу) ---------- */
if (matchMedia('(hover: hover)').matches) {
  document.querySelectorAll<HTMLElement>('[data-spec]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
      el.style.setProperty('--spec', '1');
    });
    el.addEventListener('pointerleave', () => el.style.setProperty('--spec', '0'));
  });
}

/* ---------- Counters ---------- */
const fmt = new Intl.NumberFormat('ru-RU');
const cio = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    cio.unobserve(e.target);
    const el = e.target as HTMLElement;
    const to = Number(el.dataset.to);
    const suffix = el.dataset.suffix ?? '';
    if (reduce) continue;
    const t0 = performance.now(), dur = 1800;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const v = Math.round(to * (1 - Math.pow(2, -10 * p)));
      el.textContent = fmt.format(p === 1 ? to : v) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}, { threshold: 0.6 });
document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => { if (!reduce) el.textContent = '0' + (el.dataset.suffix ?? ''); cio.observe(el); });

/* ---------- Anatomy: active layer ---------- */
const anatomy = document.querySelector<HTMLElement>('[data-anatomy]');
if (anatomy) {
  const steps = Array.from(anatomy.querySelectorAll<HTMLElement>('[data-step]'));
  const layers = Array.from(anatomy.querySelectorAll<HTMLElement>('[data-layer]'));
  const setActive = (k: string) => {
    anatomy.dataset.active = k;
    steps.forEach((s) => s.classList.toggle('is-active', s.dataset.step === k));
    layers.forEach((l) => l.classList.toggle('is-active', l.dataset.layer === k));
  };
  const aio = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.step!);
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => aio.observe(s));
}

/* ---------- Lead form ---------- */
document.querySelectorAll<HTMLInputElement>('[data-phone]').forEach((inp) => {
  const format = () => {
    // National 10 digits. Handles habits: "8 928…", "+7 928…", pasted "8 (861) …".
    const raw = inp.value.replace(/\D/g, '');
    let p = inp.value.trim().startsWith('+7') ? raw.slice(1) : raw;
    if (p.length === 11 && (p[0] === '8' || p[0] === '7')) p = p.slice(1); // trunk/country prefix typed in full
    if (p.startsWith('89') || p.startsWith('79')) p = p.slice(1); // "8 9xx" / "7 9xx" → mobile 9xx (no 89x/79x area codes)
    p = p.slice(0, 10);
    let out = '+7';
    if (p.length) out += ' (' + p.slice(0, 3);
    if (p.length >= 3) out += ')';
    if (p.length > 3) out += ' ' + p.slice(3, 6);
    if (p.length > 6) out += '-' + p.slice(6, 8);
    if (p.length > 8) out += '-' + p.slice(8, 10);
    inp.value = out;
  };
  inp.addEventListener('input', format);
  inp.addEventListener('focus', () => { if (!inp.value) inp.value = '+7 ('; });
  inp.addEventListener('blur', () => { if (inp.value.replace(/\D/g, '').length <= 1) inp.value = ''; });
});

document.querySelectorAll<HTMLFormElement>('form[data-lead]').forEach((form) => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = form.querySelector<HTMLElement>('[data-status]')!;
    const btn = form.querySelector<HTMLButtonElement>('[data-submit]')!;
    if (!form.checkValidity()) {
      const bad = form.querySelector<HTMLInputElement>(':invalid');
      status.textContent = bad?.name === 'consent' ? 'Нужно согласие на обработку данных.' : 'Проверьте имя и телефон.';
      bad?.focus();
      return;
    }
    const fd = new FormData(form);
    const data = {
      name: String(fd.get('name') ?? ''),
      phone: String(fd.get('phone') ?? ''),
      services: fd.getAll('service').map(String),
      object: String(fd.get('object') ?? ''),
      comment: String(fd.get('comment') ?? ''),
      page: location.pathname,
      website: String(fd.get('website') ?? ''),
    };
    const endpoint = import.meta.env.PUBLIC_LEAD_ENDPOINT as string | undefined;
    btn.disabled = true;
    status.textContent = 'Отправляем…';
    try {
      if (endpoint) {
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(String(r.status));
        form.classList.add('is-sent');
      } else {
        const body = `Имя: ${data.name}\nТелефон: ${data.phone}\nИнтересует: ${data.services.join(', ') || '—'}\nОбъект: ${data.object || '—'}\nКомментарий: ${data.comment || '—'}\nСтраница: ${data.page}`;
        location.href = `mailto:orders@imperia-kuban.ru?subject=${encodeURIComponent('Заявка с сайта')}&body=${encodeURIComponent(body)}`;
        status.textContent = 'Открываем почту — осталось нажать «Отправить».';
      }
    } catch {
      status.textContent = 'Не получилось отправить. Позвоните нам: +7 928 239-54-01';
    } finally {
      btn.disabled = false;
    }
  });
});

/* ---------- Scroll scenes (GSAP, загружается по требованию) ---------- */
async function scenes() {
  const hero = document.querySelector<HTMLElement>('[data-scene="hero"]');
  const manifest = document.querySelectorAll<HTMLElement>('[data-words]');
  const parallax = document.querySelectorAll<HTMLElement>('[data-parallax]');
  const stack = document.querySelector<HTMLElement>('[data-stack]');
  if (reduce || (!hero && !manifest.length && !parallax.length && !stack)) return;

  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  lenis?.on('scroll', ScrollTrigger.update);

  if (hero) {
    const q = <T extends Element = HTMLElement>(s: string) => hero.querySelector<T>(s);
    const mobile = innerWidth < 834;
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.7 } });
    tl.to(q('.hero__hint'), { opacity: 0, duration: 0.06 }, 0)
      .to(q('.hero__content'), { opacity: 0, y: -50, scale: 0.97, duration: 0.2 }, 0.03)
      .to(q('.sash--l'), { rotateY: mobile ? 70 : 76, duration: 0.55 }, 0.08)
      .to(q('.sash--r'), { rotateY: mobile ? -70 : -76, duration: 0.55 }, 0.08)
      .to(hero.querySelectorAll('.sash'), { '--glare': '60%', duration: 0.5 }, 0.08)
      .to(q('.hero__bg img'), { scale: 1, duration: 0.95 }, 0)
      .to(q('.hero__frame'), { scale: 1.45, opacity: 0, duration: 0.3 }, 0.58)
      .fromTo(q('.hero__after'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.2 }, 0.76);
  }

  manifest.forEach((el) => {
    const walk = (node: Node) => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          (child.textContent ?? '').split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.append(part);
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.append(s); }
          });
          child.replaceWith(frag);
        } else walk(child);
      }
    };
    walk(el);
    gsap.to(el.querySelectorAll('.w'), { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true } });
  });

  parallax.forEach((el) => {
    const img = el.querySelector('img');
    if (img) gsap.fromTo(img, { yPercent: -6 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  if (stack) {
    gsap.fromTo(stack, { '--gap': '10px' }, { '--gap': innerWidth < 834 ? '34px' : '46px', ease: 'none', scrollTrigger: { trigger: stack, start: 'top 85%', end: 'top 25%', scrub: true } });
  }
}
const idle = (window as any).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1));
if (document.querySelector('[data-scene="hero"]')) scenes(); else idle(() => scenes());

import hero from '../assets/img/hero.jpg';
import aluminiy from '../assets/img/aluminiy.jpg';
import metalloplastik from '../assets/img/metalloplastik.jpg';
import vorota from '../assets/img/vorota.jpg';
import split from '../assets/img/split.jpg';
import setki from '../assets/img/setki.jpg';
import remont from '../assets/img/remont.jpg';
import terrace from '../assets/img/project-terrace.jpg';
import store from '../assets/img/project-store.jpg';
import factory from '../assets/img/factory.jpg';

export const img = { hero, aluminiy, metalloplastik, vorota, split, setki, remont, terrace, store, factory };

const now = new Date();
/** Полных лет с августа 1993 */
export const years = now.getFullYear() - 1993 - (now.getMonth() < 7 ? 1 : 0);
export const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
export const yearsLabel = `${years} ${plural(years, 'год', 'года', 'лет')}`;

export const site = {
  name: 'Империя Окон',
  legal: 'ООО «Империя окон»',
  description:
    'Производство и установка окон, дверей, фасадов и витражей из алюминия и ПВХ в Краснодаре и крае с 1993 года. Ворота и роллеты, сплит-системы, москитные сетки, ремонт окон.',
  phone: '+7 928 239-54-01',
  phoneHref: 'tel:+79282395401',
  phone2: '+7 928 239-54-00',
  phone2Href: 'tel:+79282395400',
  email: 'orders@imperia-kuban.ru',
  zip: '350051',
  city: 'Краснодар',
  street: 'ул. Монтажников, 3/2 к2',
  mapUrl: 'https://yandex.ru/maps/?pt=38.964884,45.059669&z=17&l=map',
  hours: 'Пн–Пт, 9:00–17:30',
  hoursNote: 'Сб–Вс — выходной',
  socials: [
    { name: 'Telegram', href: 'https://t.me/imperiaokon_krd' },
    { name: 'VK', href: 'https://vk.com/imperiaokon_krd' },
    { name: 'MAX', href: 'https://max.ru/u/f9LHodD0cOLcJJ2rA1drMhCrtzu4Itfd01FV19ROWZfuKwnPPbaRQbMZMSE' },
  ],
};

export const nav = [
  { href: '/#napravleniya', label: 'Продукция' },
  { href: '/portfolio', label: 'Проекты' },
  { href: '/o-kompanii', label: 'О компании' },
  { href: '/blog', label: 'Журнал' },
  { href: '/kontakti', label: 'Контакты' },
];

export const stats = [
  { to: years, suffix: '', label: `${plural(years, 'год', 'года', 'лет')} на рынке светопрозрачных конструкций` },
  { to: 8900, suffix: '+', label: 'реализованных проектов — от квартиры до фасада' },
  { to: 9500, suffix: '+', label: 'клиентов, которые возвращаются и советуют нас' },
];

export const partners = [
  'REHAU', 'Schüco', 'Deceuninck', 'MACO', 'Alutech', 'Realit', 'СИАЛ', 'Brusbox',
  'Hörmann', 'DoorHan', 'VELUX', 'Mitsubishi', 'Panasonic', 'Toshiba', 'General',
];

export const process = [
  { n: '01', title: 'Замер', text: 'Инженер приезжает на объект, снимает размеры и сразу обсуждает с вами варианты.' },
  { n: '02', title: 'Проект и визуализация', text: 'Показываем, как будет выглядеть результат, ещё до производства. Подбираем профиль, стекло и фурнитуру под задачу и бюджет.' },
  { n: '03', title: 'Производство', text: 'Изготавливаем конструкции на собственном производстве на современном оборудовании и с контролем каждого изделия.' },
  { n: '04', title: 'Монтаж', text: 'Устанавливают наши собственные бригады — опытные, обученные, отвечающие за результат.' },
  { n: '05', title: 'Сервис', text: 'Регулируем, обслуживаем и ремонтируем окна и двери, чтобы они работали как в первый день.' },
];

export const advantages = [
  { title: 'Индивидуальный подход', text: 'Решение под ваш объект, а не «типовое окно из каталога».' },
  { title: 'Собственные бригады', text: 'Опытные монтажники в штате — качество установки под нашим контролем.' },
  { title: 'Визуализация', text: 'Покажем, как будет выглядеть результат, до начала производства.' },
  { title: 'Честная цена', text: 'Специалисты предложат лучший вариант под задачу — без лишних опций.' },
];

export const projects = [
  { title: 'Панорамная терраса', type: 'Алюминий', tag: 'aluminiy', text: 'Раздвижная панорамная система с тонким профилем.', image: terrace },
  { title: 'Витрина и входная группа', type: 'Алюминий', tag: 'aluminiy', text: 'Витринное остекление и входная группа для торгового помещения.', image: store },
  { title: 'Фасадное остекление', type: 'Алюминий', tag: 'aluminiy', text: 'Стоечно-ригельный фасад офисного здания.', image: aluminiy },
  { title: 'Частный дом', type: 'Алюминий', tag: 'aluminiy', text: 'Панорамные окна в пол и раздвижные порталы.', image: hero },
  { title: 'Квартира', type: 'ПВХ', tag: 'metalloplastik', text: 'Поворотно-откидные окна с фурнитурой MACO.', image: metalloplastik },
  { title: 'Гараж', type: 'Ворота', tag: 'vorota-i-rolleti', text: 'Секционные ворота с автоматическим приводом.', image: vorota },
];

/** Путь страницы без base, .html и слеша на конце: '/aluminiy'. Для canonical и активного пункта меню. */
export const routePath = (p: string) => { const b = import.meta.env.BASE_URL.replace(/\/$/, ''); let c = p.replace(/(\/index)?\.html$/, '').replace(/\/$/, ''); if (b && c.startsWith(b)) c = c.slice(b.length); return c || '/'; };

/** Абсолютный URL с учётом base (для JSON-LD). */
export const absUrl = (p: string, siteUrl: URL | undefined) => {
  const b = import.meta.env.BASE_URL.replace(/\/$/, '');
  return new URL(b && p.startsWith(b + '/') ? p : b + p, siteUrl).href;
};

/** Бренды по категориям (список брендов — с прежнего сайта). */
export const partnerGroups = [
  { k: 'ПВХ-профиль', items: ['REHAU', 'Deceuninck', 'Brusbox'] },
  { k: 'Алюминиевые системы', items: ['Schüco', 'Alutech', 'Realit', 'СИАЛ'] },
  { k: 'Фурнитура', items: ['MACO'] },
  { k: 'Мансардные окна', items: ['VELUX'] },
  { k: 'Ворота', items: ['Hörmann', 'DoorHan'] },
  { k: 'Кондиционеры', items: ['Mitsubishi', 'Panasonic', 'Toshiba', 'General'] },
];

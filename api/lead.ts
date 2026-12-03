/**
 * Приём заявок с сайта → Telegram.
 * Vercel Function (Node.js, Web-standard `fetch` export). Форма шлёт сюда JSON, если PUBLIC_LEAD_ENDPOINT=/api/lead.
 *
 * Переменные окружения (Vercel → Project → Settings → Environment Variables):
 *   TELEGRAM_BOT_TOKEN — токен бота от @BotFather
 *   TELEGRAM_CHAT_ID   — id чата/группы, куда падают заявки (бот должен быть добавлен в группу)
 * Секреты живут только на сервере и никогда не попадают в браузер.
 */
type Lead = { name?: unknown; phone?: unknown; services?: unknown; object?: unknown; comment?: unknown; page?: unknown; website?: unknown };

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function handleLead(request: Request, env: Record<string, string | undefined> = process.env): Promise<Response> {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'method_not_allowed' });
  const token = env.TELEGRAM_BOT_TOKEN, chat = env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return json(500, { ok: false, error: 'not_configured' });

  const raw = await request.text();
  if (raw.length > 10_000) return json(413, { ok: false, error: 'too_large' });
  let d: Lead;
  try { d = JSON.parse(raw); } catch { return json(400, { ok: false, error: 'bad_json' }); }

  if (str(d.website, 200)) return json(200, { ok: true }); // honeypot: бот заполнил скрытое поле — молча игнорируем

  const name = str(d.name, 80);
  const phone = str(d.phone, 40);
  const digits = phone.replace(/\D/g, '');
  if (!name || digits.length < 10 || digits.length > 12) return json(422, { ok: false, error: 'invalid' });

  const services = Array.isArray(d.services) ? d.services.filter((s): s is string => typeof s === 'string').map((s) => s.slice(0, 60)).slice(0, 8) : [];
  const lines = [
    '🪟 <b>Заявка с сайта</b>',
    `<b>Имя:</b> ${esc(name)}`,
    `<b>Телефон:</b> <a href="tel:+${digits.replace(/^8/, '7')}">${esc(phone)}</a>`,
    services.length ? `<b>Интересует:</b> ${esc(services.join(', '))}` : '',
    str(d.object, 60) ? `<b>Объект:</b> ${esc(str(d.object, 60))}` : '',
    str(d.comment, 2000) ? `<b>Комментарий:</b>\n${esc(str(d.comment, 2000))}` : '',
    str(d.page, 200) ? `<i>Страница: ${esc(str(d.page, 200))}</i>` : '',
  ].filter(Boolean);

  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: lines.join('\n'), parse_mode: 'HTML', disable_web_page_preview: true }),
  });
  if (!r.ok) return json(502, { ok: false, error: 'delivery_failed' });
  return json(200, { ok: true });
}

export default { fetch: (request: Request) => handleLead(request) };

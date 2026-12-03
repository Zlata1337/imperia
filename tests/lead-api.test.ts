// Unit-тест функции приёма заявок: node --test tests/lead-api.test.ts (Node ≥ 23, type stripping)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleLead } from '../api/lead.ts';

const env = { TELEGRAM_BOT_TOKEN: 'TEST', TELEGRAM_CHAT_ID: '123' };
const req = (body: unknown, method = 'POST') => new Request('http://x/api/lead', { method, body: method === 'POST' ? JSON.stringify(body) : undefined });
let sent: any[] = [];
globalThis.fetch = (async (url: string, init: any) => { sent.push({ url, body: JSON.parse(init.body) }); return new Response('{"ok":true}'); }) as any;

test('valid lead is delivered with escaped HTML', async () => {
  sent = [];
  const r = await handleLead(req({ name: 'Иван <script>', phone: '+7 (928) 123-45-67', services: ['Алюминий'], object: 'Квартира', comment: 'Окно 1400×1400', page: '/aluminiy' }), env);
  assert.equal(r.status, 200);
  assert.equal(sent.length, 1);
  assert.match(sent[0].url, /\/botTEST\/sendMessage$/);
  assert.equal(sent[0].body.chat_id, '123');
  assert.match(sent[0].body.text, /Иван &lt;script&gt;/);
  assert.match(sent[0].body.text, /tel:\+79281234567/);
});
test('honeypot is silently ignored', async () => { sent = []; const r = await handleLead(req({ name: 'Bot', phone: '+7 (928) 123-45-67', website: 'spam.com' }), env); assert.equal(r.status, 200); assert.equal(sent.length, 0); });
test('invalid phone → 422', async () => { const r = await handleLead(req({ name: 'Иван', phone: '123' }), env); assert.equal(r.status, 422); });
test('bad json → 400', async () => { const r = await handleLead(new Request('http://x', { method: 'POST', body: '{oops' }), env); assert.equal(r.status, 400); });
test('GET → 405', async () => { const r = await handleLead(req(null, 'GET'), env); assert.equal(r.status, 405); });
test('missing env → 500', async () => { const r = await handleLead(req({ name: 'a', phone: '+79281234567' }), {}); assert.equal(r.status, 500); });
test('telegram failure → 502', async () => {
  const f = globalThis.fetch; globalThis.fetch = (async () => new Response('', { status: 400 })) as any;
  const r = await handleLead(req({ name: 'Иван', phone: '+7 (928) 123-45-67' }), env); globalThis.fetch = f; assert.equal(r.status, 502);
});

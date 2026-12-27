// node --test workers/cn-avisos-whatsapp/worker.test.mjs   (no llama a Meta ni a Shopify)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker, { chileanMobile } from './worker.js';

const YO = '56900000001', OTRO = '56900000002';
function setup(extra = {}, answer = () => Response.json({ messages: [{ id: 'wamid.1' }] })) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const DB = { prepare: (q) => ({ bind: (...a) => ({
    run: async () => ({ meta: { changes: Number(db.prepare(q).run(...a).changes) } }),
    first: async () => db.prepare(q).get(...a) ?? null }) }) };
  const calls = [];
  globalThis.fetch = async (u, o) => { calls.push({ u, o, body: JSON.parse(o.body) }); return answer(); };
  const env = { DB, MODE: 'prueba', SHOP_DOMAIN: 't.myshopify.com', SHOPIFY_WEBHOOK_SECRET: 's', META_APP_SECRET: 'm', META_VERIFY_TOKEN: 'v',
    PHONE_SALT: 'x', WHATSAPP_TOKEN: 'tok', PHONE_NUMBER_ID: '1', TEMPLATE_NAME: 'pedido_en_camino', TEMPLATE_LANG: 'es_CL', TEST_RECIPIENTS: '+56 9 0000 0001', ...extra };
  return { db, env, calls, state: () => db.prepare('SELECT estado FROM avisos').get()?.estado };
}
const order = (o = {}) => ({ id: 10, name: '#1003', financial_status: 'paid', cancelled_at: null, note_attributes: [{ name: 'Avisos por WhatsApp', value: 'Sí' }],
  shipping_address: { country_code: 'CL', phone: YO }, fulfillments: [{ status: 'success', tracking_url: 'https://seguimiento.example/1' }], ...o });
async function shop(env, o, { secret = 's', domain = 't.myshopify.com', topic = 'orders/fulfilled' } = {}) {
  const body = JSON.stringify(o);
  const r = await worker.fetch(new Request('https://w/shopify', { method: 'POST', body, headers: { 'x-shopify-hmac-sha256': createHmac('sha256', secret).update(body).digest('base64'), 'x-shopify-shop-domain': domain, 'x-shopify-topic': topic } }), env);
  return [r.status, await r.text()];
}
async function wa(env, value, secret = 'm') {
  const body = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: '1' }, ...value } }] }] });
  return (await worker.fetch(new Request('https://w/whatsapp', { method: 'POST', body, headers: { 'x-hub-signature-256': 'sha256=' + createHmac('sha256', secret).update(body).digest('hex') } }), env)).status;
}

test('envía una sola vez al número autorizado, sin nombrar el producto', async () => {
  const s = setup();
  assert.deepEqual(await shop(s.env, order()), [200, 'enviado']);
  assert.deepEqual(await shop(s.env, order(), { topic: 'orders/updated' }), [200, 'ya avisado']);
  assert.equal(s.calls.length, 1);
  assert.equal(s.calls[0].body.to, YO);
  assert.deepEqual(s.calls[0].body.template.components[0].parameters.map((p) => p.text), ['#1003', 'https://seguimiento.example/1']);
  assert.doesNotMatch(s.calls[0].o.body, /cerveza|cuello/i);
});
test('eventos simultáneos: un solo mensaje', async () => {
  const s = setup(); await Promise.all([1, 2, 3].map(() => shop(s.env, order()))); assert.equal(s.calls.length, 1);
});
test('modo de prueba (o modo mal escrito): a otros números nunca se envía', async () => {
  for (const MODE of ['prueba', undefined, 'Produccion ']) {
    const s = setup({ MODE });
    assert.deepEqual(await shop(s.env, order({ shipping_address: { country_code: 'CL', phone: OTRO } })), [200, 'simulado']);
    assert.equal(s.calls.length, 0);
  }
});
test('no envía sin cada condición', async () => {
  const cases = { 'sin aceptación': { note_attributes: [] }, 'sin pago completo': { financial_status: 'refunded' }, cancelado: { cancelled_at: 'x' }, 'fuera de Chile': { shipping_address: { country_code: 'AR', phone: YO } },
    'sin celular chileno': { shipping_address: { country_code: 'CL', phone: '221234567' } }, 'sin seguimiento': { fulfillments: [{ tracking_url: 'http://inseguro.example' }] }, 'pedido inválido': { name: 'texto libre raro' } };
  for (const [why, o] of Object.entries(cases)) { const s = setup(); assert.deepEqual(await shop(s.env, order(o)), [200, why]); assert.equal(s.calls.length, 0); }
});
test('rechaza firmas falsas, otra tienda y secretos ausentes', async () => {
  const s = setup();
  assert.equal((await shop(s.env, order(), { secret: 'malo' }))[0], 401);
  assert.equal((await shop(s.env, order(), { domain: 'otra.myshopify.com' }))[0], 403);
  assert.equal(await wa(s.env, {}, 'malo'), 401);
  assert.equal((await shop(setup({ SHOPIFY_WEBHOOK_SECRET: undefined }).env, order()))[0], 401);
  assert.equal((await shop(setup({ WHATSAPP_TOKEN: undefined }).env, order()))[0], 503);
  assert.equal(s.calls.length, 0);
});
test('BAJA detiene los avisos y no guarda el teléfono', async () => {
  const s = setup();
  assert.equal(await wa(s.env, { messages: [{ from: YO, text: { body: 'Baja por favor' } }] }), 200);
  assert.deepEqual(await shop(s.env, order()), [200, 'cliente dado de baja']);
  assert.doesNotMatch(JSON.stringify(s.db.prepare('SELECT * FROM bajas').all()), /90000/);
});
test('fallos de Meta: límite reintenta, rechazo y corte no duplican', async () => {
  let s = setup({}, () => new Response('{}', { status: 429 })); assert.equal((await shop(s.env, order()))[0], 503); assert.equal(s.state(), undefined);
  s = setup({}, () => Response.json({ error: { code: 132001 } }, { status: 404 })); await shop(s.env, order()); assert.equal(s.state(), 'error 132001');
  globalThis.fetch = async () => Response.json({ messages: [{ id: 'wamid.2' }] }); assert.deepEqual(await shop(s.env, order()), [200, 'enviado']); assert.deepEqual(await shop(s.env, order()), [200, 'ya avisado']);
  s = setup({}, () => { throw new Error('corte'); }); await shop(s.env, order()); assert.equal(s.state(), 'incierto'); await shop(s.env, order()); assert.equal(s.calls.length, 1);
});
test('registra la entrega y verifica el webhook de Meta', async () => {
  const s = setup(); await shop(s.env, order());
  assert.match(s.db.prepare('SELECT wamid FROM avisos').get().wamid, /^[0-9a-f]{64}$/); // el original puede contener el teléfono
  await wa(s.env, { statuses: [{ id: 'wamid.1', status: 'delivered' }] }); assert.equal(s.state(), 'entregado');
  const get = async (t) => { const r = await worker.fetch(new Request(`https://w/whatsapp?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=123`), s.env); return [r.status, await r.text()]; };
  assert.deepEqual(await get('v'), [200, '123']); assert.equal((await get('malo'))[0], 403);
});
test('formatos de celular chileno', () => {
  for (const p of ['+56 9 0000 0001', '900000001', '0056900000001']) assert.equal(chileanMobile(p), YO);
  for (const p of ['', null, '12345', '+54 9 11 0000 0000']) assert.equal(chileanMobile(p), null);
});

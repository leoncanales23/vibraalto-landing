// Avisos de despacho por WhatsApp (API oficial de Meta) para la tienda Shopify.
// Solo envía "tu pedido va en camino": no promociona, no vende y no nombra el producto.
// En modo de prueba solo escribe a los números de TEST_RECIPIENTS.

const GRAPH = 'https://graph.facebook.com/v27.0';
const CONSENT_KEY = 'Avisos por WhatsApp';
const TOPICS = new Set(['orders/fulfilled', 'orders/partially_fulfilled', 'orders/updated']);
const STOP = /^\s*(baja|stop|parar|cancelar|salir|no m[aá]s)\b/i;
const MAX_BODY = 1_000_000;
const enc = new TextEncoder();

const reply = (status, text) => new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

function decode(text, format) {
  try {
    if (format === 'hex') {
      if (!/^[0-9a-f]{64}$/i.test(text)) return null;
      return Uint8Array.from(text.match(/../g), (h) => parseInt(h, 16));
    }
    return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  } catch { return null; }
}

const key = (secret, use) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [use]);

async function signed(secret, body, signature, format) {
  const sig = signature && decode(signature, format);
  if (!secret || !sig) return false;
  return crypto.subtle.verify('HMAC', await key(secret, 'verify'), sig, body);
}

// Ni el teléfono ni el identificador de Meta (que puede contenerlo) se guardan: solo su huella con sal.
async function huella(env, value) {
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', await key(env.PHONE_SALT, 'sign'), enc.encode(value))));
}

// Solo celulares chilenos: Meta limita los mensajes por país.
export function chileanMobile(raw) {
  let d = String(raw || '').replace(/\D/g, '').replace(/^00/, '');
  if (d.length === 9) d = '56' + d;
  return /^569\d{8}$/.test(d) ? d : null;
}

function trackingUrl(order) {
  for (const f of order.fulfillments || []) {
    if (f.status === 'cancelled') continue;
    for (const u of [f.tracking_url, ...(f.tracking_urls || [])]) {
      try { if (u && new URL(u).protocol === 'https:') return new URL(u).href; } catch { /* enlace inválido */ }
    }
  }
  return null;
}

// Devuelve el motivo para no avisar, o los datos del aviso.
function plan(order) {
  if (!order || !order.id || !/^#?[\w-]{1,20}$/.test(order.name || '')) return { skip: 'pedido inválido' };
  if (order.cancelled_at) return { skip: 'cancelado' };
  if (order.financial_status !== 'paid') return { skip: 'sin pago completo' };
  const ok = (order.note_attributes || []).some((a) => a.name === CONSENT_KEY && a.value === 'Sí');
  if (!ok) return { skip: 'sin aceptación' };
  const ship = order.shipping_address || {};
  if (ship.country_code !== 'CL') return { skip: 'fuera de Chile' };
  const phone = chileanMobile(ship.phone || order.phone);
  if (!phone) return { skip: 'sin celular chileno' };
  const url = trackingUrl(order);
  if (!url) return { skip: 'sin seguimiento' };
  return { id: String(order.id), name: order.name, phone, url };
}

const setState = (env, id, estado, wamid = null) =>
  env.DB.prepare('UPDATE avisos SET estado = ?, wamid = COALESCE(?, wamid) WHERE pedido = ?').bind(estado, wamid, id).run();

async function shopify(request, env) {
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY) return reply(413, 'demasiado grande');
  if (!(await signed(env.SHOPIFY_WEBHOOK_SECRET, body, request.headers.get('x-shopify-hmac-sha256'), 'base64'))) return reply(401, 'firma inválida');
  if (request.headers.get('x-shopify-shop-domain') !== env.SHOP_DOMAIN) return reply(403, 'otra tienda');
  if (!TOPICS.has(request.headers.get('x-shopify-topic'))) return reply(200, 'evento ignorado');

  let order;
  try { order = JSON.parse(new TextDecoder().decode(body)); } catch { return reply(400, 'json inválido'); }
  const p = plan(order);
  if (p.skip) return reply(200, p.skip);

  const live = env.MODE === 'produccion';
  const allowed = String(env.TEST_RECIPIENTS || '').split(',').map(chileanMobile).filter(Boolean);
  const mustSend = live || allowed.includes(p.phone);
  if (!env.PHONE_SALT || (mustSend && !(env.WHATSAPP_TOKEN && env.PHONE_NUMBER_ID))) return reply(503, 'sin configurar');
  if (await env.DB.prepare('SELECT 1 FROM bajas WHERE huella = ?').bind(await huella(env, p.phone)).first()) return reply(200, 'cliente dado de baja');

  // Reserva única por pedido: Shopify puede repetir el mismo evento. Solo se reintenta si Meta lo rechazó, porque ese mensaje nunca salió.
  const claim = await env.DB.prepare("INSERT INTO avisos (pedido, estado) VALUES (?, ?) ON CONFLICT (pedido) DO UPDATE SET estado = excluded.estado WHERE avisos.estado LIKE 'error %'").bind(p.id, mustSend ? 'enviando' : 'simulado').run();
  if (!claim.meta.changes) return reply(200, 'ya avisado');
  if (!mustSend) return reply(200, 'simulado');

  const text = (t) => ({ type: 'text', text: t });
  let res, data = {};
  try {
    res = await fetch(GRAPH + '/' + env.PHONE_NUMBER_ID + '/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: { authorization: 'Bearer ' + env.WHATSAPP_TOKEN, 'content-type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', to: p.phone, type: 'template',
        template: { name: env.TEMPLATE_NAME, language: { code: env.TEMPLATE_LANG }, components: [{ type: 'body', parameters: [text(p.name), text(p.url)] }] },
      }),
    });
    data = await res.json().catch(() => ({}));
  } catch {
    // No se sabe si Meta lo recibió: no se reintenta, para no escribir dos veces al cliente.
    await setState(env, p.id, 'incierto');
    return reply(200, 'resultado incierto');
  }
  if (res.ok) {
    const wamid = data.messages?.[0]?.id;
    await setState(env, p.id, 'enviado', wamid ? await huella(env, wamid) : null);
    return reply(200, 'enviado');
  }
  if (res.status === 429) {
    await env.DB.prepare('DELETE FROM avisos WHERE pedido = ?').bind(p.id).run();
    return reply(503, 'reintentar');
  }
  await setState(env, p.id, res.status >= 500 ? 'incierto' : 'error ' + (Number(data.error?.code) || res.status));
  return reply(200, 'rechazado por Meta');
}

function verifyMeta(url, env) {
  const q = url.searchParams;
  const ok = env.META_VERIFY_TOKEN && q.get('hub.mode') === 'subscribe' && q.get('hub.verify_token') === env.META_VERIFY_TOKEN;
  const challenge = q.get('hub.challenge') || '';
  return ok && /^[\w-]{1,200}$/.test(challenge) ? reply(200, challenge) : reply(403, 'no autorizado');
}

async function meta(request, env) {
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY) return reply(413, 'demasiado grande');
  const sig = (request.headers.get('x-hub-signature-256') || '').replace(/^sha256=/, '');
  if (!(await signed(env.META_APP_SECRET, body, sig, 'hex'))) return reply(401, 'firma inválida');
  if (!env.PHONE_SALT) return reply(503, 'sin configurar');
  let data;
  try { data = JSON.parse(new TextDecoder().decode(body)); } catch { return reply(400, 'json inválido'); }
  for (const entry of data.entry || []) for (const change of entry.changes || []) {
    const v = change.value || {};
    if (v.metadata?.phone_number_id !== env.PHONE_NUMBER_ID) continue;
    for (const m of v.messages || []) {
      const said = m.text?.body || m.button?.text || '';
      if (m.from && STOP.test(said)) await env.DB.prepare('INSERT OR IGNORE INTO bajas (huella) VALUES (?)').bind(await huella(env, m.from)).run();
    }
    for (const s of v.statuses || []) {
      if (s.status === 'delivered' || s.status === 'read') await env.DB.prepare("UPDATE avisos SET estado = 'entregado' WHERE wamid = ?").bind(await huella(env, s.id)).run();
      if (s.status === 'failed') await env.DB.prepare("UPDATE avisos SET estado = ? WHERE wamid = ? AND estado != 'entregado'").bind(('fallido ' + (Number(s.errors?.[0]?.code) || '')).trim(), await huella(env, s.id)).run();
    }
  }
  return reply(200, 'ok');
}

const app = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = request.method + ' ' + url.pathname;
    try {
      if (route === 'GET /') return reply(200, 'ok');
      if (route === 'POST /shopify') return await shopify(request, env);
      if (route === 'GET /whatsapp') return verifyMeta(url, env);
      if (route === 'POST /whatsapp') return await meta(request, env);
      return reply(404, 'no existe');
    } catch (e) {
      console.error('error interno', e?.name); // sin datos del cliente
      return reply(500, 'error interno');
    }
  },
};

// Registro para diagnosticar, sin datos del cliente: evento, código y motivo.
export default {
  async fetch(request, env) {
    const res = await app.fetch(request, env);
    const path = new URL(request.url).pathname;
    if (request.method === 'POST' && (path === '/shopify' || path === '/whatsapp')) {
      console.log(path, (request.headers.get('x-shopify-topic') || '').slice(0, 40), res.status, await res.clone().text());
    }
    return res;
  },
};

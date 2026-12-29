// Fotos que el cliente adjunta a su consulta. Se guardan 7 días en KV (FOTOS)
// y se ven en un enlace con código aleatorio que viaja dentro del mensaje de WhatsApp.
const DIAS = 7;
const MAX_FOTOS = 6;
const MAX_FOTO = 1_500_000;
const POR_HORA = 10;

const SEGURO = { 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
const json = (dato, status = 200) => Response.json(dato, { status, headers: { ...SEGURO, 'Cache-Control': 'no-store' } });
const pagina = (cuerpo, status = 200) => new Response(`<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Fotos de la consulta | Astorga</title><link rel="icon" href="/est/icono.png"><link rel="stylesheet" href="/est/estilo.css?v=5"><body><main class="banda recibidas">${cuerpo}</main></body></html>`, {
  status,
  headers: { ...SEGURO, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" },
});

// Freno simple por conexión. Vive en la caché de cada centro de datos: reduce abusos, no es un límite exacto.
async function excedido(request) {
  const datos = new TextEncoder().encode(request.headers.get('CF-Connecting-IP') || '');
  const huella = [...new Uint8Array(await crypto.subtle.digest('SHA-256', datos))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const llave = new Request(`${new URL(request.url).origin}/fotos/_freno/${huella}/${Math.floor(Date.now() / 3.6e6)}`);
  const previo = await caches.default.match(llave);
  const usados = previo ? Number(await previo.text()) : 0;
  if (usados >= POR_HORA) return true;
  await caches.default.put(llave, new Response(String(usados + 1), { headers: { 'Cache-Control': 'max-age=3600' } }));
  return false;
}

export async function onRequestPost({ request, env, params }) {
  if (params.ruta) return json({ error: 'No existe' }, 404);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'Origen no permitido' }, 403);
  const largo = Number(request.headers.get('Content-Length'));
  if (!largo || largo > MAX_FOTOS * MAX_FOTO + 10_000) return json({ error: 'Las fotos pesan demasiado' }, 413);
  if (await excedido(request)) return json({ error: 'Demasiados envíos' }, 429);

  let fotos;
  try {
    fotos = (await request.formData()).getAll('foto');
  } catch {
    return json({ error: 'Envío no válido' }, 400);
  }
  if (!fotos.length || fotos.length > MAX_FOTOS) return json({ error: 'Cantidad no válida' }, 400);
  for (const f of fotos) {
    if (typeof f === 'string' || f.size > MAX_FOTO) return json({ error: 'Foto no válida' }, 400);
    const [a, b, c] = new Uint8Array(await f.slice(0, 3).arrayBuffer());
    if (a !== 0xff || b !== 0xd8 || c !== 0xff) return json({ error: 'Foto no válida' }, 400);
  }
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await env.FOTOS.put(id, await new Blob(fotos).arrayBuffer(), { expirationTtl: DIAS * 86400, metadata: { pesos: fotos.map((f) => f.size) } });
  return json({ id }, 201);
}

export async function onRequestGet({ env, params }) {
  const [id, numero, sobra] = params.ruta || [];
  const vencida = () => pagina('<h1>Estas fotos ya no están disponibles</h1><p>Se borran a los 7 días. Pídelas de nuevo por WhatsApp.</p>', 404);
  if (!/^[0-9a-f]{24}$/.test(id || '') || sobra) return vencida();
  const { value, metadata } = await env.FOTOS.getWithMetadata(id, 'arrayBuffer');
  if (!value) return vencida();
  const { pesos } = metadata;
  if (numero === undefined) {
    return pagina(`<h1>Fotos de la consulta</h1><p>Se borran a los 7 días. Toca una para verla completa.</p><div class="fotos">${pesos.map((_, i) => `<a href="/fotos/${id}/${i + 1}"><img src="/fotos/${id}/${i + 1}" alt="Foto ${i + 1} del vehículo"></a>`).join('')}</div>`);
  }
  const n = /^[1-6]$/.test(numero) ? Number(numero) : 0;
  if (!n || n > pesos.length) return vencida();
  const inicio = pesos.slice(0, n - 1).reduce((s, p) => s + p, 0);
  return new Response(value.slice(inicio, inicio + pesos[n - 1]), { headers: { ...SEGURO, 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' } });
}

import { B, pagina, lectura, panel, noEsta, mapa } from './vistas.js';
import { FOTOS, SECCIONES } from './fotos.js';
import semilla from './semilla.json';

const DIA = 864e5, PARTE = 9e5, MAX = 10e6, TOTAL = 3e8;
const TIPOS = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'image/gif': 1, 'audio/mpeg': 1, 'audio/mp4': 1, 'application/pdf': 1 };
const AJUSTES = ['titulo', 'lema', 'sobre', 'foto', 'correo', 'enlaces', 'resenas_abiertas', 'intro', 'portada', 'buscadores'];
const te = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const huella = async (s) => hex(await crypto.subtle.digest('SHA-256', te.encode(s)));
const azar = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
const txt = (v, n) => (typeof v === 'string' ? v : '').replace(/\r\n?/g, '\n').trim().slice(0, n);
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'texto';
const SEG = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex, nofollow',
  'content-security-policy': "default-src 'none'; img-src 'self' blob:; media-src 'self'; font-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
// Solo entra en buscadores si la autora lo activa en el panel.
const html = (h, status = 200, a = {}) => { const c = { ...SEG, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }; if (a.buscadores === 'si') delete c['x-robots-tag']; return new Response(h, { status, headers: c }); };
const js = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { ...SEG, 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const mal = (m, s = 400) => js({ error: m }, s);
const cookie = (v, seg) => ({ 'set-cookie': `voz=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${seg}` });

export default {
  async fetch(req, env) {
    try { return await rutas(req, env, new URL(req.url)); } catch (e) { console.error(e.stack || e); return mal('Algo falló. Inténtalo de nuevo.', 500); }
  },
};

async function rutas(req, env, u) {
  const db = env.DB, q = (s, ...a) => db.prepare(s).bind(...a), p = u.pathname.replace(/\/+$/, ''), ver = req.method === 'GET' || req.method === 'HEAD';
  const aj = async () => Object.fromEntries((await q("SELECT clave, valor FROM ajustes WHERE clave NOT LIKE '\\_%' ESCAPE '\\'").all()).results.map((r) => [r.clave, r.valor]));
  const uno = async (k) => (await q('SELECT valor FROM ajustes WHERE clave=?', k).first())?.valor;
  const pon = (k, v) => q('INSERT INTO ajustes (clave,valor) VALUES (?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', k, v);

  if (!(await uno('_lista'))) await db.batch([
    ...semilla.map((t, i) => q("INSERT OR IGNORE INTO textos (id,slug,titulo,resena,cuerpo,cancion,fecha,seccion,frase,estado) VALUES (?,?,?,?,?,?,?,?,?,'publicado')", semilla.length - i, t.slug, t.titulo, t.resena, t.cuerpo, t.cancion, t.fecha, t.seccion, t.frase)),
    ...Object.entries({ titulo: 'Lo que no digo en voz alta', lema: 'Pensamientos, Silencios y Pausas', _ip: azar(), _lista: '1' }).map(([k, v]) => q('INSERT OR IGNORE INTO ajustes VALUES (?,?)', k, v)),
  ]);

  if (ver) {
    if (p !== B && (!p || '/' + slug(decodeURIComponent(p)) === B)) return Response.redirect(u.origin + B, 302);
    if (p === B) { const a = await aj(); return html(pagina(a, (await q("SELECT * FROM textos WHERE estado='publicado' ORDER BY fecha DESC, id DESC").all()).results, u.searchParams.get('seccion')), 200, a); }
    if (p === '/sitemap.xml') return new Response(mapa((await aj()).buscadores === 'si' ? (await q("SELECT slug FROM textos WHERE estado='publicado'").all()).results : []), { headers: { ...SEG, 'content-type': 'application/xml' } });
    if (p === '/admin') return html(panel());
    if (p.startsWith(B + '/')) {
      const t = await q("SELECT * FROM textos WHERE slug=? AND estado='publicado'", p.slice(B.length + 1)).first(), a = await aj();
      if (!t) return html(noEsta(a), 404);
      const lista = (await q("SELECT * FROM textos WHERE estado='publicado' ORDER BY fecha DESC, id DESC").all()).results;
      const ids = [...t.cuerpo.matchAll(/\[\[archivo:([0-9a-f]{24})\]\]/g)].map((m) => m[1]).slice(0, 40);
      const arch = ids.length ? (await q(`SELECT id,nombre,tipo FROM archivos WHERE id IN (${ids.map(() => '?')})`, ...ids).all()).results : [];
      const res = (await q("SELECT nombre,mensaje FROM resenas WHERE texto_id=? AND estado='visible' ORDER BY id DESC LIMIT 100", t.id).all()).results;
      return html(lectura(a, t, res, Object.fromEntries(arch.map((x) => [x.id, x])), lista), 200, a);
    }
    if (p.startsWith('/a/')) return archivo(req, q, p.slice(3));
  }
  if (!p.startsWith('/api/')) return html(noEsta(await aj()), 404);

  // ---- API ----
  const r = p.slice(5), ahora = Date.now();
  if (!ver && req.headers.get('origin') !== u.origin) return mal('Origen no permitido.', 403);
  const ip = await huella((await uno('_ip')) + new Date().toISOString().slice(0, 10) + (req.headers.get('cf-connecting-ip') || ''));
  const cuantos = async (k, ms) => (await q('SELECT COUNT(*) n FROM intentos WHERE clave=? AND creado>?', k, ahora - ms).first()).n;
  const anota = (...ks) => db.batch([q('DELETE FROM intentos WHERE creado<?', ahora - DIA), ...ks.map((k) => q('INSERT INTO intentos VALUES (?,?)', k, ahora))]);
  const cuerpo = async () => { if (+req.headers.get('content-length') > 4e5) return null; try { const o = JSON.parse(await req.text()); return o && typeof o === 'object' ? o : null; } catch { return null; } };

  if (r === 'resena' && req.method === 'POST') {
    const d = await cuerpo(); if (!d) return mal('Datos inválidos.');
    if (d.web) return js({ ok: true });
    if ((await uno('resenas_abiertas')) === 'no') return mal('Las reseñas están cerradas.', 403);
    const m = txt(d.mensaje, 1200), t = await q("SELECT id FROM textos WHERE slug=? AND estado='publicado'", txt(d.slug, 80)).first();
    if (!t || m.length < 3) return mal('Escribe tu reseña antes de enviarla.');
    if ((await cuantos('r' + ip, 36e5)) >= 5 || (await cuantos('r', DIA)) >= 300) return mal('Recibimos muchas reseñas. Inténtalo más tarde.', 429);
    await anota('r' + ip, 'r');
    await q('INSERT INTO resenas (texto_id,nombre,mensaje,creado) VALUES (?,?,?,?)', t.id, txt(d.nombre, 60) || 'Anónimo', m, ahora).run();
    return js({ ok: true });
  }

  // La clave se estira en el navegador (PBKDF2); aquí llega el resultado y se guarda solo su huella.
  if (r === 'entrada' && ver) return js({ sal: (await uno('_sal')) || null });
  if (r === 'crear-clave' && req.method === 'POST') {
    const d = await cuerpo(), k = await uno('_invitacion'), [h, v] = (k || '').split(':');
    if ((await cuantos('e' + ip, 9e5)) >= 10) return mal('Demasiados intentos. Espera 15 minutos.', 429);
    if (!d || !k || +v < ahora || (await huella(txt(d.invitacion, 100))) !== h) { await anota('e' + ip); return mal('Este enlace ya se usó o venció. Pide uno nuevo.', 403); }
    if (!/^[0-9a-f]{64}$/.test(d.clave) || !/^[0-9a-f]{32}$/.test(d.sal)) return mal('Datos inválidos.');
    const uso = await q('DELETE FROM ajustes WHERE clave=? AND valor=?', '_invitacion', k).run();
    if (!uso.meta.changes) return mal('Este enlace ya se usó.', 403);
    await db.batch([pon('_sal', d.sal), pon('_clave', await huella(d.sal + d.clave)), q('DELETE FROM sesiones')]);
    return entrar();
  }
  if (r === 'entrar' && req.method === 'POST') {
    if ((await cuantos('e' + ip, 9e5)) >= 10 || (await cuantos('e', 9e5)) >= 100) return mal('Demasiados intentos. Espera 15 minutos.', 429);
    const d = await cuerpo(), sal = await uno('_sal'), c = await uno('_clave');
    if (!d || !c || (await huella(sal + txt(d.clave, 64))) !== c) { await anota('e' + ip, 'e'); return mal('La clave no es correcta.', 403); }
    return entrar();
  }
  async function entrar() {
    const s = azar();
    await db.batch([q('DELETE FROM sesiones WHERE vence<?', ahora), q('INSERT INTO sesiones VALUES (?,?)', await huella(s), ahora + 30 * DIA)]);
    return js({ ok: true }, 200, cookie(s, 30 * 86400));
  }

  // ---- Desde aquí, solo con sesión ----
  const s = /(?:^|;\s*)voz=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1], hs = s && (await huella(s));
  if (!hs || !(await q('SELECT 1 FROM sesiones WHERE huella=? AND vence>?', hs, ahora).first())) return mal('Tienes que entrar.', 401);
  if (r === 'salir' && req.method === 'POST') { await q('DELETE FROM sesiones WHERE huella=?', hs).run(); return js({ ok: true }, 200, cookie('', 0)); }
  if (r === 'todo' && ver) {
    const [t, re, ar] = await db.batch([q('SELECT * FROM textos ORDER BY fecha DESC, id DESC'), q('SELECT r.*, t.titulo FROM resenas r LEFT JOIN textos t ON t.id=r.texto_id ORDER BY r.id DESC LIMIT 500'), q('SELECT * FROM archivos ORDER BY creado DESC')]);
    return js({ secciones: SECCIONES, editoriales: Object.keys(FOTOS), ajustes: await aj(), textos: t.results, resenas: re.results, archivos: ar.results });
  }
  if (r === 'ajustes' && req.method === 'POST') {
    const d = await cuerpo(); if (!d) return mal('Datos inválidos.');
    const l = AJUSTES.filter((k) => typeof d[k] === 'string').map((k) => pon(k, txt(d[k], 2e4)));
    if (l.length) await db.batch(l);
    return js({ ok: true });
  }
  if (r === 'texto' && req.method === 'POST') {
    const d = await cuerpo(); if (!d) return mal('El texto es demasiado largo.');
    const t = [txt(d.titulo, 200), txt(d.resena, 600), txt(d.cuerpo, 2e5), txt(d.cancion, 160), /^\d{4}-\d\d-\d\d$/.test(d.fecha) ? d.fecha : new Date().toISOString().slice(0, 10), /^[0-9a-f]{24}$/.test(d.imagen) || d.imagen === 'sin' ? d.imagen : '', ['publicado', 'papelera'].includes(d.estado) ? d.estado : 'borrador', SECCIONES.includes(d.seccion) ? d.seccion : '', txt(d.frase, 400)];
    if (!t[0]) return mal('Falta el título.');
    if (t[8] && !t[2].includes(t[8])) return mal('La frase destacada tiene que estar escrita igual dentro del texto.');
    if (d.id) {
      const x = await q('UPDATE textos SET titulo=?,resena=?,cuerpo=?,cancion=?,fecha=?,imagen=?,estado=?,seccion=?,frase=? WHERE id=?', ...t, +d.id).run();
      return x.meta.changes ? js({ ok: true, id: +d.id }) : mal('Ese texto ya no existe.', 404);
    }
    let g = slug(t[0]); if (await q('SELECT 1 FROM textos WHERE slug=?', g).first()) g += '-' + azar(3);
    const x = await q('INSERT INTO textos (titulo,resena,cuerpo,cancion,fecha,imagen,estado,seccion,frase,slug) VALUES (?,?,?,?,?,?,?,?,?,?)', ...t, g).run();
    return js({ ok: true, id: x.meta.last_row_id });
  }
  if (r === 'resena-estado' && req.method === 'POST') {
    const d = await cuerpo(); if (!d || !['visible', 'pendiente', 'borrar'].includes(d.estado)) return mal('Datos inválidos.');
    await (d.estado === 'borrar' ? q('DELETE FROM resenas WHERE id=?', +d.id) : q('UPDATE resenas SET estado=? WHERE id=?', d.estado, +d.id)).run(); return js({ ok: true });
  }
  if (r === 'archivo' && req.method === 'POST') {
    const tipo = (req.headers.get('content-type') || '').split(';')[0], nombre = txt(u.searchParams.get('nombre') || '', 150) || 'archivo';
    if (!TIPOS[tipo]) return mal('Puedes subir fotos (JPG, PNG, WEBP, GIF), audios (MP3, M4A) o PDF.');
    if (+req.headers.get('content-length') > MAX) return mal('El archivo pesa más de 10 MB.', 413);
    const b = await req.arrayBuffer(); if (!b.byteLength) return mal('El archivo está vacío.'); if (b.byteLength > MAX) return mal('El archivo pesa más de 10 MB.', 413);
    if (((await q('SELECT SUM(bytes) n FROM archivos').first()).n || 0) + b.byteLength > TOTAL) return mal('No queda espacio. Borra archivos que ya no uses.', 413);
    const id = azar(12);
    for (let i = 0; i * PARTE < b.byteLength; i++) await q('INSERT INTO partes VALUES (?,?,?)', id, i, b.slice(i * PARTE, (i + 1) * PARTE)).run();
    await q('INSERT INTO archivos VALUES (?,?,?,?,?)', id, nombre, tipo, b.byteLength, ahora).run();
    return js({ ok: true, id, nombre, tipo });
  }
  if (r === 'archivo-borrar' && req.method === 'POST') {
    const d = await cuerpo(), id = txt(d?.id, 24); if (!id) return mal('Datos inválidos.');
    if (await q("SELECT 1 FROM textos WHERE imagen=? OR instr(cuerpo, ?) UNION SELECT 1 FROM ajustes WHERE clave IN ('foto','portada') AND valor=?", id, `[[archivo:${id}]]`, id).first()) return mal('Ese archivo se está usando en la página. Quítalo de ahí primero.', 409);
    await db.batch([q('DELETE FROM partes WHERE archivo=?', id), q('DELETE FROM archivos WHERE id=?', id)]); return js({ ok: true });
  }
  return mal('No existe.', 404);
}

async function archivo(req, q, id) {
  const a = await q('SELECT * FROM archivos WHERE id=?', id).first();
  if (!a) return new Response('No encontrado', { status: 404, headers: SEG });
  const h = { ...SEG, 'content-type': a.tipo, 'cache-control': 'public, max-age=31536000, immutable', 'accept-ranges': 'bytes', 'content-disposition': `${a.tipo === 'application/pdf' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(a.nombre)}` };
  let ini = 0, fin = a.bytes - 1, st = 200;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (m && (m[1] || m[2])) {
    if (m[1]) { ini = +m[1]; if (m[2]) fin = Math.min(fin, +m[2]); } else ini = Math.max(0, a.bytes - +m[2]);
    if (ini > fin) return new Response(null, { status: 416, headers: { ...SEG, 'content-range': `bytes */${a.bytes}` } });
    st = 206; h['content-range'] = `bytes ${ini}-${fin}/${a.bytes}`;
  }
  h['content-length'] = String(fin - ini + 1);
  if (req.method === 'HEAD') return new Response(null, { status: st, headers: h });
  const out = new Uint8Array(fin - ini + 1);
  for (let n = Math.floor(ini / PARTE); n * PARTE <= fin; n++) {
    const d = new Uint8Array((await q('SELECT datos FROM partes WHERE archivo=? AND n=?', id, n).first()).datos), o = n * PARTE;
    out.set(d.subarray(Math.max(0, ini - o), Math.min(d.length, fin - o + 1)), Math.max(0, o - ini));
  }
  return new Response(out, { status: st, headers: h });
}

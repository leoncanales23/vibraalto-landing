const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const B = '/lo-que-no-digo-en-voz-alta';
const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const dia = (f) => { const [a, m, d] = f.split('-'); return `<time datetime="${e(f)}">${+d} de ${MES[m - 1]} de ${a}</time>`; };
const cancion = (c) => c ? `<a class="cancion" href="https://www.youtube.com/results?search_query=${encodeURIComponent(c)}" target="_blank" rel="noopener noreferrer"><span>Para leer con</span> ${e(c)}</a>` : '';
const foto = (id, alt = '') => /^[0-9a-f]{24}$/.test(id) ? `<img src="/a/${id}" alt="${e(alt)}">` : '';

// Formato simple: línea en blanco = párrafo, *cursiva*, **negrita**, > cita, [[archivo:ID]]
export function cuerpo(t, arch = {}) {
  return t.split(/\n{2,}/).map((b) => {
    const m = /^\[\[archivo:([0-9a-f]{24})\]\]$/.exec(b.trim()), a = m && arch[m[1]];
    if (m) return !a ? '' : a.tipo.startsWith('image/') ? `<figure>${foto(a.id, a.nombre.replace(/\.\w+$/, ''))}</figure>` : a.tipo.startsWith('audio/') ? `<figure><audio controls preload="none" src="/a/${a.id}"></audio></figure>` : `<p><a href="/a/${a.id}">Descargar ${e(a.nombre)}</a></p>`;
    const cita = b.startsWith('> '), x = e(cita ? b.replace(/^> ?/gm, '') : b)
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
    return cita ? `<blockquote>${x}</blockquote>` : `<p>${x}</p>`;
  }).join('\n');
}
const base = (titulo, desc, clase, dentro, guion = '') => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(titulo)}</title><meta name="description" content="${e(desc)}"><meta name="color-scheme" content="light dark">
<link rel="preload" href="/est/literata.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/est/estilo.css"></head>
<body class="${clase}">${dentro}${guion ? `<script src="/est/${guion}" defer></script>` : ''}</body></html>`;
// El título va bajando la voz: la segunda línea es más pequeña.
const voz = (t) => { const w = t.split(/\s+/), n = w.length > 4 ? 2 : 1, k = Math.ceil(w.length / n), l = [];
  for (let i = 0; i < w.length; i += k) l.push(w.slice(i, i + k).join(' ')); return l.map((x, i) => `<span class="v${i}">${e(x)}</span>`).join(' '); };
const pie = (a) => {
  const enl = (a.enlaces || '').split('\n').map((l) => /^(.*?)\s*(https:\/\/\S+)$/.exec(l.trim())).filter(Boolean).map((m) => `<a href="${e(m[2])}" target="_blank" rel="noopener noreferrer">${e(m[1] || m[2].replace('https://', ''))}</a>`);
  if (/^[^\s@]+@[^\s@]+\.\w+$/.test(a.correo || '')) enl.unshift(`<a href="mailto:${e(a.correo)}">${e(a.correo)}</a>`);
  return `<footer>${enl.length ? `<p>${enl.join(' ')}</p>` : ''}<p class="tenue">© ${e(a.titulo)}. <a href="/admin" rel="nofollow">Entrar</a></p></footer>`;
};

export const pagina = (a, textos) => base(a.titulo, a.lema, 'inicio', `<header class="portada"><h1>${voz(a.titulo)}</h1><p>${e(a.lema)}</p></header>
<main><ol class="textos">${textos.map((t) => `<li><article>${foto(t.imagen)}<h2><a href="${B}/${t.slug}">${e(t.titulo)}</a></h2>${t.resena ? `<p>${e(t.resena)}</p>` : ''}<p class="tenue">${dia(t.fecha)}</p></article></li>`).join('')}</ol>
${textos.length ? '' : '<p>Pronto habrá textos aquí.</p>'}
${a.sobre || a.foto ? `<section class="sobre">${foto(a.foto)}<div>${cuerpo(a.sobre || '')}</div></section>` : ''}</main>${pie(a)}`);

export const lectura = (a, t, res, arch, sig) => base(`${t.titulo} | ${a.titulo}`, t.resena || a.lema, 'lectura', `<nav><a href="${B}">${e(a.titulo)}</a></nav>
<main><article><header><h1>${e(t.titulo)}</h1><p class="tenue">${dia(t.fecha)}</p>${cancion(t.cancion)}</header>
${t.imagen ? `<figure>${foto(t.imagen)}</figure>` : ''}<div class="texto">${cuerpo(t.cuerpo, arch)}</div></article>
<section class="resenas"><h2>Reseñas</h2>
${res.map((r) => `<blockquote><p>${e(r.mensaje).replace(/\n+/g, '<br>')}</p><footer>${e(r.nombre)}</footer></blockquote>`).join('')}
${a.resenas_abiertas === 'no' ? (res.length ? '' : '<p>Este texto no recibe reseñas.</p>') : `${res.length ? '' : '<p>Todavía no hay reseñas. ¿Qué te dejó este texto?</p>'}
<form id="resena" data-slug="${e(t.slug)}"><label>Tu reseña<textarea name="mensaje" rows="4" maxlength="1200" required></textarea></label>
<label>Tu nombre (opcional)<input name="nombre" maxlength="60" autocomplete="name"></label>
<label class="trampa" aria-hidden="true">Web<input name="web" tabindex="-1" autocomplete="off"></label>
<button>Enviar reseña</button><p class="tenue">Se publica después de que la autora la lea.</p><p role="status"></p></form>`}</section>
${sig ? `<p class="sigue"><span class="tenue">Seguir leyendo</span><a href="${B}/${sig.slug}">${e(sig.titulo)}</a></p>` : ''}</main>${pie(a)}`, 'lectura.js');

export const noEsta = (a) => base('No encontramos esta página', '', 'lectura', `<main><h1>Esta página guarda silencio</h1><p>El texto que buscas no está aquí. <a href="${B}">Ver todos los textos</a></p></main>`);
export const panel = () => base('Panel', '', 'panel', '<main id="p"><p>Cargando…</p></main><noscript>Activa JavaScript para usar el panel.</noscript>', 'panel.js');

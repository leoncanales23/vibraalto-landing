import { FOTOS, SECCIONES } from './fotos.js';

export const B = '/lo-que-no-digo-en-voz-alta';
const V = '6', DOM = 'https://ely.vibraalto.cl';
const INTRO = 'Textos breves para leer sin apuro. Cada uno trae su canción.';
// Cierre de la portada: foto de la autora con el paisaje ampliado. La frase es suya y solo sale si sigue escrita en ese texto.
const C = '/est/fotos/cierre', FIN = { slug: 'mi-pijama-y-yo', frase: 'y si el destino tiene memoria,\nme debe un final bonito' };
const AUTORA = `<picture><source media="(max-width:47.99rem)" srcset="${C}-m-480.webp 480w, ${C}-m-860.webp 860w" sizes="100vw" width="860" height="1326"><img src="${C}-1432.webp" srcset="${C}-1024.webp 1024w, ${C}-1432.webp 1432w" sizes="100vw" width="1432" height="732" alt="La autora, de espaldas sobre una moto, frente a una carretera al atardecer." loading="lazy" decoding="async"></picture>`;
const cierre = (a, textos, p) => { if (a.foto === 'sin') return p; const t = textos.find((x) => x.slug === FIN.slug && x.cuerpo.includes(FIN.frase));
  return `<div class="cierre">${subida(a.foto, 'La autora') || AUTORA}${t ? `<blockquote><p>${e(FIN.frase).replace('\n', '<br>')}</p><footer><a href="${B}/${t.slug}">${e(t.titulo)}</a></footer></blockquote>` : ''}${p}</div>`; };
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const dia = (f) => { const [a, m, d] = f.split('-'); return `<time datetime="${e(f)}">${+d} de ${MES[m - 1]} de ${a}</time>`; };
const minutos = (t) => Math.max(1, Math.round(t.cuerpo.split(/\s+/).length / 200));
const meta = (t) => `<p class="meta">${dia(t.fecha)}<span>${minutos(t)} min de lectura</span></p>`;
export const ancla = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-');
const ID = /^[0-9a-f]{24}$/;
const subida = (id, alt = '') => ID.test(id) ? `<img src="/a/${id}" alt="${e(alt)}" loading="lazy" decoding="async">` : '';

// Foto de una historia: la que subió la autora o, si no hay, la editorial. 'sin' = la autora prefirió no llevar foto.
const suya = (t) => ID.test(t.imagen), edit = (t) => !suya(t) && t.imagen !== 'sin' && FOTOS[t.slug];
const forma = (t) => suya(t) ? 'v' : edit(t)?.forma || 't';
const tono = (t) => 'tono-' + (FOTOS[t.slug]?.tono || 'lino');
const img = (n, f, sizes, ya, alt = f.alt) => `<img src="/est/fotos/${n}-${f.anchos[1] || f.anchos[0]}.webp" srcset="${f.anchos.map((w) => `/est/fotos/${n}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}" width="${f.w}" height="${f.h}" alt="${e(alt)}" ${ya ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const foto = (t, sizes, ya, alt) => suya(t) ? `<img src="/a/${t.imagen}" alt="" ${ya ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : edit(t) ? img(t.slug, edit(t), sizes, ya, alt) : '';

// Formato simple: línea en blanco = párrafo, *cursiva*, **negrita**, > cita, [[archivo:ID]]
export function cuerpo(t, arch = {}, frase = '', extra) {
  const f = e(frase); let puesta = !f;
  return t.split(/\n{2,}/).map((b) => {
    const m = /^\[\[archivo:([0-9a-f]{24})\]\]$/.exec(b.trim()), a = m && arch[m[1]];
    if (m) return !a ? '' : a.tipo.startsWith('image/') ? `<figure>${subida(a.id, a.nombre.replace(/\.\w+$/, ''))}</figure>` : a.tipo.startsWith('audio/') ? `<figure><audio controls preload="none" src="/a/${a.id}"></audio></figure>` : `<p><a href="/a/${a.id}">Descargar ${e(a.nombre)}</a></p>`;
    const antes = extra && b.startsWith(extra.antes) ? extra.html : '', cita = b.startsWith('> ');
    let x = e(cita ? b.replace(/^> ?/gm, '') : b);
    if (!puesta && x.includes(f)) { puesta = true; const [i, ...r] = x.split(f), d = r.join(f); x = `${i.replace(/\n$/, '')}<strong class="frase${i.trim() ? '' : ' ini'}${d.trim() ? '' : ' fi'}">${f}</strong>${d.replace(/^\n/, '')}`; }
    x = x.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
    return antes + (cita ? `<blockquote>${x}</blockquote>` : `<p>${x}</p>`);
  }).join('\n');
}

const base = ({ titulo, desc = '', url = '', og, clase, dentro, guion, ld, cabeza = '' }) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(titulo)}</title>${desc ? `<meta name="description" content="${e(desc)}">` : ''}<meta name="color-scheme" content="light dark"><meta name="theme-color" content="#F5F0E8" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#1D1B19" media="(prefers-color-scheme:dark)">
${url ? `<link rel="canonical" href="${DOM + url}"><meta property="og:type" content="${ld ? 'article' : 'website'}"><meta property="og:locale" content="es_CL"><meta property="og:title" content="${e(titulo)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${DOM + url}">${og ? `<meta property="og:image" content="${DOM + og}"><meta name="twitter:card" content="summary_large_image">` : ''}` : ''}
<link rel="icon" href="/est/icono.svg" type="image/svg+xml"><link rel="preload" href="/est/cormorant.woff2" as="font" type="font/woff2" crossorigin>${cabeza}<link rel="stylesheet" href="/est/estilo.css?v=${V}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body class="${clase}">${dentro}${guion ? `<script src="/est/${guion}?v=${V}" defer></script>` : ''}</body></html>`;

// El título baja la voz: la segunda línea es más pequeña.
const voz = (t) => { const w = t.split(/\s+/), k = w.length > 4 ? Math.ceil(w.length / 2) : w.length;
  return `<span>${e(w.slice(0, k).join(' '))}</span>${w.length > k ? ` <span class="bajo">${e(w.slice(k).join(' '))}</span>` : ''}`; };
const pie = (a, ia, fin) => {
  const enl = (a.enlaces || '').split('\n').map((l) => /^(.*?)\s*(https:\/\/\S+)$/.exec(l.trim())).filter(Boolean).map((m) => `<a href="${e(m[2])}" target="_blank" rel="noopener noreferrer">${e(m[1] || m[2].replace('https://', ''))}</a>`);
  if (/^[^\s@]+@[^\s@]+\.\w+$/.test(a.correo || '')) enl.unshift(`<a href="mailto:${e(a.correo)}">${e(a.correo)}</a>`);
  return `<footer class="pie"><p class="firma"><a href="${B}">${e(a.titulo)}</a></p>${enl.length ? `<p>${enl.join(' ')}</p>` : ''}<p class="tenue">${ia ? `Las fotos de portada y de las historias${fin ? ', y parte de este paisaje,' : ''} son creación de <a class="lab" href="https://vibraalto.cl/tiendas" target="_blank" rel="noopener noreferrer">Lab VibraAlto.cl</a> con inteligencia artificial.<br>` : ''}<a href="#arriba">Volver al inicio</a> <a href="/admin" rel="nofollow">Entrar</a></p></footer>`;
};
const cinta = (a, sigue = '') => `<header class="cinta" id="arriba"><a href="${B}">${e(a.titulo)}</a>${sigue}</header>`;

// La frase destacada de cada historia, textual, sobre su foto.
const cita = (t) => t.frase ? `<p class="cita${t.frase.length > 100 ? ' larga' : ''}"><q>${e(t.frase)}</q></p>` : '';
const tarjeta = (t, c, sizes) => `<article class="carta ${c} ${tono(t)}${forma(t) === 't' ? ' sinfoto' : ''}">${forma(t) === 't' ? '' : `<div class="marco">${foto(t, sizes, false, '')}${cita(t)}</div>`}<div class="dice"><h3><a href="${B}/${t.slug}">${e(t.titulo)}</a></h3>${t.resena ? `<p>${e(t.resena)}</p>` : ''}${meta(t)}</div></article>`;
// Compone la galería: las panorámicas van a todo el ancho, las demás de a dos; la que queda sola pone su texto al lado.
export function galeria(l) {
  const h = []; let par = 0;
  for (let i = 0; i < l.length;) {
    const t = l[i], s = l[i + 1];
    if (forma(t) === 'p') { h.push(tarjeta(t, 'pan', '100vw')); i++; continue; }
    if (s && forma(s) !== 'p') { const inv = par++ % 2; h.push(`<div class="par${inv ? ' inv' : ''}">${tarjeta(t, forma(t), '(min-width:48rem) 45vw, 90vw')}${tarjeta(s, forma(s), '(min-width:48rem) 45vw, 90vw')}</div>`); i += 2; continue; }
    h.push(tarjeta(t, 'lado ' + forma(t), '(min-width:48rem) 50vw, 90vw')); i++;
  }
  return h.join('\n');
}

export function pagina(a, textos, sec) {
  const usadas = SECCIONES.filter((s) => textos.some((t) => t.seccion === s)), elegida = usadas.find((s) => ancla(s) === sec);
  const [d, ...resto] = textos, lista = elegida ? textos.filter((t) => t.seccion === elegida) : resto, uno = d && d.cuerpo.split(/\n{2,}/).slice(0, 2).join('\n\n');
  const P = '/est/fotos/portada', propia = ID.test(a.portada || '');
  const hero = propia ? `<img src="/a/${a.portada}" alt="" fetchpriority="high">` : `<picture><source media="(max-width:47.99rem)" srcset="${P}-m-480.webp 480w, ${P}-m-864.webp 864w" sizes="100vw" width="864" height="1536"><img src="${P}-1536.webp" srcset="${P}-1024.webp 1024w, ${P}-1536.webp 1536w" sizes="100vw" width="1536" height="864" alt="Una mujer, de espaldas, escribe en un cuaderno junto a la ventana al caer la tarde." fetchpriority="high"></picture>`;
  return base({ titulo: elegida ? `${elegida} | ${a.titulo}` : a.titulo, desc: `${a.lema}. ${a.intro ?? INTRO}`, url: B, og: '/est/fotos/og-portada.jpg', clase: 'inicio', dentro: `<a class="salta" href="#historias">Ir a las historias</a>
<header class="portada" id="arriba">${hero}<div><h1>${voz(a.titulo)}</h1><p class="lema">${e(a.lema)}</p>${(a.intro ?? INTRO) ? `<p class="intro">${e(a.intro ?? INTRO)}</p>` : ''}</div></header>
<main>${d && !elegida ? `<section class="destacada ${tono(d)}">${forma(d) === 't' ? '' : `<div class="marco">${foto(d, '100vw')}${cita(d)}</div>`}<div class="dentro"><h2><a href="${B}/${d.slug}">${e(d.titulo)}</a></h2><div class="abre">${cuerpo(uno.replace(/\[\[.*?\]\]/g, ''))}${meta(d)}<a class="leer" href="${B}/${d.slug}" aria-label="Leer historia: ${e(d.titulo)}">Leer historia</a></div></div></section>` : ''}
<section class="historias" id="historias"><h2>${elegida ? e(elegida) : 'Historias'}</h2>
${usadas.length > 1 ? `<nav class="secciones" aria-label="Secciones"><a href="${B}#historias"${elegida ? '' : ' aria-current="page"'}>Todas</a>${usadas.map((s) => `<a href="${B}?seccion=${ancla(s)}#historias"${s === elegida ? ' aria-current="page"' : ''}>${e(s)}</a>`).join('')}</nav>` : ''}
${textos.length ? galeria(lista) : '<p>Pronto habrá textos aquí.</p>'}</section>
${a.sobre ? `<section class="sobre"><h2>Quien escribe</h2><div>${cuerpo(a.sobre)}</div></section>` : ''}</main>${cierre(a, textos, pie(a, !propia || textos.some(edit), a.foto !== 'sin' && !ID.test(a.foto || '')))}` });
}

export function lectura(a, t, res, arch, todos) {
  const i = todos.findIndex((x) => x.slug === t.slug), nueva = todos[i - 1], vieja = todos[i + 1], fm = forma(t), ed = edit(t), url = `${B}/${t.slug}`;
  const otros = todos.filter((x) => x.slug !== t.slug), rel = [...otros.filter((x) => x.seccion && x.seccion === t.seccion), ...otros.filter((x) => !x.seccion || x.seccion !== t.seccion)].slice(0, 2);
  const og = suya(t) ? `/a/${t.imagen}` : ed ? `/est/fotos/og-${t.slug}.jpg` : '/est/fotos/og-portada.jpg';
  const extra = ed?.otra && { antes: ed.otra.antes, html: `<figure class="respiro">${img(t.slug + '-2', ed.otra, '(min-width:62rem) 60rem, 100vw')}</figure>` };
  return base({ titulo: `${t.titulo} | ${a.titulo}`, desc: t.resena || a.lema, url, og, clase: `lectura ${tono(t)}`, guion: 'lectura.js',
    ld: { '@context': 'https://schema.org', '@type': 'Article', headline: t.titulo, description: t.resena || undefined, datePublished: t.fecha, inLanguage: 'es', image: DOM + og, mainEntityOfPage: DOM + url, isPartOf: { '@type': 'Blog', name: a.titulo, url: DOM + B } },
    dentro: `<a class="salta" href="#texto">Ir al texto</a><div class="avance" aria-hidden="true"></div>${cinta(a)}
<main><article><header class="tapa ${fm}">${fm === 't' ? '' : `<div class="marco">${foto(t, fm === 'p' ? '100vw' : '(min-width:48rem) 50vw, 100vw', true)}</div>`}
<div><h1>${e(t.titulo)}</h1>${meta(t)}${t.cancion ? `<p class="cancion">Para leer con <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(t.cancion)}" target="_blank" rel="noopener noreferrer">${e(t.cancion)}</a></p>` : ''}</div></header>
<div class="texto" id="texto">${cuerpo(t.cuerpo, arch, t.frase, extra)}</div>
<div class="fin"><svg viewBox="0 0 120 12" aria-hidden="true"><path d="M2 6C22 6 26 2 40 6S64 10 78 6s20 0 40 0"/></svg><button type="button" id="compartir" class="sec" hidden>Compartir este texto</button><p role="status" id="copiado"></p></div></article>
<section class="resenas"><div><h2>¿Qué te dejó este texto?</h2>
${a.resenas_abiertas === 'no' ? '' : `<form id="resena" data-slug="${e(t.slug)}"><label>Tu reflexión<textarea name="mensaje" rows="5" maxlength="1200" required></textarea></label>
<label>Tu nombre (opcional)<input name="nombre" maxlength="60" autocomplete="name"></label>
<label class="trampa" aria-hidden="true">Web<input name="web" tabindex="-1" autocomplete="off"></label>
<button>Enviar reflexión</button><p class="tenue">La autora la lee antes de publicarla.</p><p role="status"></p></form>`}</div>
<div class="voces">${res.length ? res.map((r) => `<blockquote><p>${e(r.mensaje).replace(/\n+/g, '<br>')}</p><footer>${e(r.nombre)}</footer></blockquote>`).join('') : `<p class="tenue">${a.resenas_abiertas === 'no' ? 'Este texto no recibe reflexiones por ahora.' : 'Todavía nadie ha respondido. Puedes ser la primera voz.'}</p>`}</div></section>
${rel.length ? `<section class="otras"><h2>Otras historias</h2><div class="par">${rel.map((x) => tarjeta(x, 'h', '(min-width:48rem) 45vw, 90vw')).join('')}</div></section>` : ''}
<nav class="paso" aria-label="Más textos">${vieja ? `<a href="${B}/${vieja.slug}" rel="prev"><span>Anterior</span>${e(vieja.titulo)}</a>` : '<span></span>'}${nueva ? `<a href="${B}/${nueva.slug}" rel="next"><span>Siguiente</span>${e(nueva.titulo)}</a>` : ''}</nav></main>${pie(a, !!ed || rel.some(edit))}` });
}

export const noEsta = (a) => base({ titulo: 'No encontramos esta página', clase: 'lectura', dentro: `${cinta(a)}<main><div class="tapa t"><div><h1>Esta página guarda silencio</h1><p>El texto que buscas no está aquí. <a href="${B}">Ver todas las historias</a></p></div></div></main>` });
export const panel = () => base({ titulo: 'Panel', clase: 'panel', guion: 'panel.js', dentro: '<main id="p"><p>Cargando…</p></main><noscript>Activa JavaScript para usar el panel.</noscript>' });
export const mapa = (l) => `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[`<url><loc>${DOM + B}</loc></url>`, ...l.map((t) => `<url><loc>${DOM + B}/${t.slug}</loc></url>`)].join('')}</urlset>`;

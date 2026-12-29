const P = document.getElementById('p'), casa = '/lo-que-no-digo-en-voz-alta';
const aviso = document.body.appendChild(document.createElement('div')); aviso.id = 'aviso'; aviso.setAttribute('role', 'status');
let D, vista = 'textos', sucio = false, reloj;
const di = (t, mal) => { aviso.textContent = t; aviso.className = mal ? 'mal' : ''; clearTimeout(reloj); reloj = setTimeout(() => { aviso.textContent = ''; }, mal ? 8000 : 4000); };
// h('div', {…}, hijos): crea elementos sin insertar HTML ajeno
const h = (n, p = {}, ...c) => { const e = document.createElement(n); for (const k in p) k.startsWith('on') || k in e ? (e[k] = p[k]) : e.setAttribute(k, p[k]); e.append(...c.flat().filter((x) => x != null && x !== false)); return e; };
async function api(r, d, o = {}) {
  let x, j; try { x = await fetch('/api/' + r, d === undefined ? {} : { method: 'POST', body: d instanceof Blob ? d : JSON.stringify(d), ...o }); j = await x.json(); } catch { throw Error('Sin conexión. Inténtalo de nuevo.'); }
  if (x.status === 401 && D) { di('Tu sesión terminó. Copia lo que no guardaste y vuelve a entrar.', true); throw Error('Tu sesión terminó. Copia lo que no guardaste y recarga para entrar.'); }
  if (!x.ok) throw Object.assign(Error(j.error), { st: x.status }); return j;
}
const con = (f) => async (ev) => { ev?.preventDefault(); const b = ev?.submitter || ev?.currentTarget; if (b) b.disabled = true; try { await f(ev); } catch (e) { di(e.message, true); } if (b) b.disabled = false; };
const campo = (t, el) => h('label', {}, t, el);
const caja = (n, v = '', p = {}) => h('input', { name: n, value: v, ...p }), area = (n, v = '', r = 4, p = {}) => h('textarea', { name: n, value: v, rows: r, ...p });
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function estirar(clave, sal) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: new TextEncoder().encode(sal) }, k, 256));
}
async function inicio() {
  const inv = /^#invitacion=(\w+)$/.exec(location.hash)?.[1];
  if (inv) return crear(inv);
  try { D = await api('todo'); pinta(); } catch (e) { if (e.st === 401) entrar(); else P.replaceChildren(h('p', {}, e.message)); }
}
function entrar() {
  const c = caja('clave', '', { type: 'password', autocomplete: 'current-password', required: true });
  P.replaceChildren(h('h1', {}, 'Entrar al panel'), h('form', { onsubmit: con(async () => {
    const { sal } = await api('entrada'); if (!sal) throw Error('Primero hay que activar el panel con el enlace de invitación.');
    await api('entrar', { clave: await estirar(c.value, sal) }); await inicio(); }) }, campo('Tu clave', c), h('button', {}, 'Entrar')), h('p', { className: 'tenue' }, 'Si la olvidaste, pide un enlace nuevo a VibraAlto.')); c.focus();
}
function crear(inv) {
  const a = caja('a', '', { type: 'password', autocomplete: 'new-password', required: true, minLength: 10 }), b = caja('b', '', { type: 'password', autocomplete: 'new-password', required: true });
  P.replaceChildren(h('h1', {}, 'Crea tu clave'), h('p', {}, 'Solo tú la conocerás. Usa 10 caracteres o más.'), h('form', { onsubmit: con(async () => {
    if (a.value.length < 10) throw Error('Usa al menos 10 caracteres.'); if (a.value !== b.value) throw Error('Las dos claves no coinciden.');
    const sal = hex(crypto.getRandomValues(new Uint8Array(16))); await api('crear-clave', { invitacion: inv, sal, clave: await estirar(a.value, sal) });
    history.replaceState(null, '', '/admin'); await inicio(); di('Listo, ya puedes editar tu página.'); }) }, campo('Clave nueva', a), campo('Repite la clave', b), h('button', {}, 'Guardar clave')));
}
const seguro = () => !sucio || confirm('Tienes cambios sin guardar. ¿Salir igual?');
const ir = (v) => { if (!seguro()) return; sucio = false; vista = v; pinta(); scrollTo(0, 0); };
const refresca = async () => { D = await api('todo'); sucio = false; pinta(); };
addEventListener('beforeunload', (e) => { if (sucio) e.preventDefault(); });
P.addEventListener('input', (e) => { if (D && e.target.type !== 'file') sucio = true; });
function pinta() {
  const n = D.resenas.filter((r) => r.estado === 'pendiente').length;
  const tab = (v, t) => h('button', { type: 'button', className: 'sec', 'aria-current': String(vista === v), onclick: () => ir(v) }, t);
  P.replaceChildren(h('h1', {}, 'Tu página'), h('div', { className: 'barra' }, tab('textos', 'Textos'), tab('resenas', n ? `Reseñas (${n} por revisar)` : 'Reseñas'), tab('pagina', 'Portada y datos'), tab('archivos', 'Fotos y archivos')),
    ...{ textos, resenas, pagina, archivos }[vista](),
    h('p', { className: 'barra' }, h('a', { href: casa, target: '_blank' }, 'Ver mi página'), h('a', { href: '#', onclick: con(async (e) => { e.preventDefault(); if (!seguro()) return; await api('salir', {}); sucio = false; location.reload(); }) }, 'Cerrar sesión')));
}
const EST = { publicado: 'Publicado', borrador: 'Borrador, solo lo ves tú', papelera: 'En la papelera' };
function textos() {
  const fila = (t) => h('div', { className: 'fila' }, h('div', {}, h('strong', {}, t.titulo), h('div', { className: 'tenue' }, `${t.fecha} · ${EST[t.estado]}`)), h('button', { type: 'button', className: 'sec', onclick: () => editor(t) }, 'Editar'));
  const v = D.textos.filter((t) => t.estado !== 'papelera'), x = D.textos.filter((t) => t.estado === 'papelera');
  return [h('button', { type: 'button', onclick: () => editor({ fecha: new Date().toLocaleDateString('sv'), estado: 'borrador' }) }, 'Escribir un texto nuevo'), ...v.map(fila), x.length && h('h2', {}, 'Papelera'), ...x.map(fila)].filter(Boolean);
}
// Las fotos se achican antes de subir; de paso se pierde la ubicación que guarda el teléfono.
async function preparar(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { if (/^image\/hei/.test(f.type)) throw Error('Ese formato de foto (HEIC) no se puede subir. Guárdala como JPG.'); return f; }
  const i = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw Error('No se pudo leer esa foto.'); }), k = Math.min(1, 1800 / Math.max(i.width, i.height));
  const c = h('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return new Promise((r, no) => c.toBlob((b) => b ? r(b) : no(Error('No se pudo preparar la foto.')), f.type === 'image/png' ? 'image/png' : 'image/jpeg', .86));
}
async function subir(f) {
  di('Subiendo ' + f.name + '…'); const b = await preparar(f), t = { 'audio/x-m4a': 'audio/mp4', 'audio/mp3': 'audio/mpeg' }[b.type] || b.type;
  if (b.size > 10e6) throw Error('El archivo pesa más de 10 MB.');
  const a = await api('archivo?nombre=' + encodeURIComponent(f.name), b, { headers: { 'content-type': t } }); D.archivos.unshift({ ...a, bytes: b.size }); di('Archivo subido.'); return a;
}
const elegir = (acepta, f) => { const i = h('input', { type: 'file', accept: acepta }); i.onchange = con(async () => { if (i.files[0]) await f(await subir(i.files[0])); }); i.click(); };
const FOTO = 'image/jpeg,image/png,image/webp,image/gif', TODO = FOTO + ',audio/mpeg,audio/mp4,.m4a,application/pdf';
function selFoto(id, cambia, editorial) {
  const z = h('div', { className: 'barra' }), pon = (n) => { id = n; cambia(n); sucio = true; dib(); };
  const dib = () => z.replaceChildren(...[(/^\w{24}$/.test(id) || (!id && editorial)) && h('img', { src: id ? '/a/' + id : `/est/fotos/${editorial}-640.webp`, alt: 'Foto elegida', width: 120 }), h('button', { type: 'button', className: 'sec', onclick: () => elegir(FOTO, (a) => pon(a.id)) }, (id && id !== 'sin') || (!id && editorial) ? 'Cambiar foto' : 'Subir foto'), (editorial ? id !== 'sin' : id) && h('button', { type: 'button', className: 'sec', onclick: () => pon(editorial ? 'sin' : '') }, 'Quitar foto'), editorial && id && h('button', { type: 'button', className: 'sec', onclick: () => pon('') }, 'Volver a la foto original')].filter(Boolean));
  dib(); return z;
}
function editor(t) {
  let img = t.imagen || '';
  const secc = h('select', { name: 'seccion' }, h('option', { value: '' }, 'Sin sección'), D.secciones.map((s) => h('option', { value: s }, s))); secc.value = t.seccion || '';
  const c = area('cuerpo', t.cuerpo, 18), f = h('form', { onsubmit: con(async (ev) => guarda(ev.submitter.value)) },
    campo('Título', caja('titulo', t.titulo, { required: true, maxLength: 200 })), campo('Reseña corta (aparece en la portada)', area('resena', t.resena, 2, { maxLength: 600 })), campo('Texto', c),
    h('p', { className: 'tenue' }, 'Deja una línea en blanco entre párrafos. *Así* queda en cursiva y **así** en negrita.'),
    h('button', { type: 'button', className: 'sec', onclick: () => elegir(TODO, (a) => { const p = c.selectionEnd ?? c.value.length; c.value = `${c.value.slice(0, p).trimEnd()}\n\n[[archivo:${a.id}]]\n\n${c.value.slice(p).trimStart()}`.trim(); sucio = true; }) }, 'Agregar foto, audio o PDF en el texto'),
    h('div', { className: 'dos' }, campo('Canción que acompaña', caja('cancion', t.cancion, { maxLength: 160, placeholder: 'Canción — Artista' })), campo('Fecha', caja('fecha', t.fecha, { type: 'date', required: true }))),
    campo('Frase destacada (sale sobre la foto y dentro del texto). Cópiala tal como está escrita', area('frase', t.frase, 2, { maxLength: 400 })), campo('Sección', secc),
    h('div', {}, 'Foto principal', selFoto(img, (n) => { img = n; }, D.editoriales.includes(t.slug) && t.slug)),
    h('div', { className: 'barra' }, h('button', { value: 'publicado' }, t.estado === 'publicado' ? 'Guardar cambios' : 'Publicar'), h('button', { className: 'sec', value: 'borrador' }, t.estado === 'publicado' ? 'Ocultar de la página' : 'Guardar borrador'),
      t.id && t.estado !== 'papelera' && h('button', { className: 'sec', value: 'papelera' }, 'Mover a la papelera'), h('button', { type: 'button', className: 'sec', onclick: () => ir('textos') }, 'Volver')));
  async function guarda(estado) {
    await api('texto', { id: t.id, imagen: img, estado, ...Object.fromEntries(new FormData(f)) }); vista = 'textos'; await refresca(); scrollTo(0, 0);
    di({ publicado: 'Publicado. Ya se ve en tu página.', borrador: 'Guardado. Solo lo ves tú.', papelera: 'Está en la papelera. Puedes recuperarlo cuando quieras.' }[estado]);
  }
  sucio = false; P.replaceChildren(h('h1', {}, t.id ? 'Editar texto' : 'Texto nuevo'), f); scrollTo(0, 0);
}
function resenas() {
  if (!D.resenas.length) return [h('p', {}, 'Cuando alguien deje una reseña, aparecerá aquí para que decidas si se publica.')];
  const pon = (r, estado) => con(async () => { if (estado === 'borrar' && !confirm('¿Borrar esta reseña para siempre?')) return; await api('resena-estado', { id: r.id, estado }); await refresca(); di({ visible: 'Reseña publicada.', pendiente: 'Reseña oculta.', borrar: 'Reseña borrada.' }[estado]); });
  return [...D.resenas].sort((a, b) => (b.estado === 'pendiente') - (a.estado === 'pendiente')).map((r) => h('div', { className: 'fila' }, h('div', {}, h('p', {}, r.mensaje), h('div', { className: 'tenue' }, `${r.nombre}, sobre “${r.titulo || 'texto'}” · ${r.estado === 'visible' ? 'Publicada' : 'Por revisar'}`)),
    h('div', { className: 'barra' }, r.estado === 'visible' ? h('button', { type: 'button', className: 'sec', onclick: pon(r, 'pendiente') }, 'Ocultar') : h('button', { type: 'button', onclick: pon(r, 'visible') }, 'Publicar'), h('button', { type: 'button', className: 'sec', onclick: pon(r, 'borrar') }, 'Borrar'))));
}
function pagina() {
  const a = D.ajustes; let foto = a.foto || '', portada = a.portada || '';
  const bu = h('select', { name: 'buscadores' }, h('option', { value: 'no' }, 'No, solo quien tenga el enlace'), h('option', { value: 'si' }, 'Sí, que aparezca en Google')); bu.value = a.buscadores || 'no';
  const ab = h('select', { name: 'resenas_abiertas' }, h('option', { value: 'si' }, 'Sí, yo apruebo cada una'), h('option', { value: 'no' }, 'No recibir reseñas')); ab.value = a.resenas_abiertas || 'si';
  const f = h('form', { onsubmit: con(async () => { await api('ajustes', { ...Object.fromEntries(new FormData(f)), foto, portada }); await refresca(); di('Guardado. Ya se ve en tu página.'); }) },
    campo('Título de la página', caja('titulo', a.titulo, { required: true })), campo('Frase bajo el título', caja('lema', a.lema)), campo('Invitación a leer', caja('intro', a.intro ?? 'Textos breves para leer sin apuro. Cada uno trae su canción.')), h('div', {}, 'Foto de portada (si no subes una, se usa la original)', selFoto(portada, (n) => { portada = n; })), campo('Sobre ti (opcional)', area('sobre', a.sobre, 6)), h('div', {}, 'Tu foto (cierra la página)', selFoto(foto, (n) => { foto = n; }, 'autora')),
    campo('Correo público (opcional)', caja('correo', a.correo, { type: 'email' })), campo('Redes, una por línea: nombre y enlace', area('enlaces', a.enlaces, 3, { placeholder: 'Instagram https://instagram.com/tu-cuenta' })), campo('¿Recibir reseñas de lectores?', ab), campo('¿Aparecer en buscadores?', bu), h('button', {}, 'Guardar cambios'));
  return [f];
}
function archivos() {
  return [h('button', { type: 'button', onclick: () => elegir(TODO, async () => refresca()) }, 'Subir archivo'), h('p', { className: 'tenue' }, 'Fotos, audios MP3 o M4A y PDF, hasta 10 MB cada uno. Quien tenga el enlace de un archivo puede verlo.'),
    ...D.archivos.map((x) => h('div', { className: 'fila' }, h('div', {}, x.tipo.startsWith('image/') && h('img', { src: '/a/' + x.id, alt: '', loading: 'lazy' }), h('a', { href: '/a/' + x.id, target: '_blank' }, x.nombre), h('div', { className: 'tenue' }, Math.max(1, Math.round(x.bytes / 1000)).toLocaleString('es-CL') + ' KB')),
      h('button', { type: 'button', className: 'sec', onclick: con(async () => { if (!confirm('¿Borrar este archivo para siempre?')) return; await api('archivo-borrar', { id: x.id }); await refresca(); di('Archivo borrado.'); }) }, 'Borrar')))];
}
inicio();

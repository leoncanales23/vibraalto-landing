const $ = (s) => document.querySelector(s), av = $('.avance'), tx = $('#texto'), cinta = $('.cinta');
// Avance de lectura; la cinta se retira al bajar y vuelve al subir.
let y0 = scrollY, pide = false;
const mide = () => { pide = false; const r = tx.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .7 - r.top) / r.height)); av.style.transform = `scaleX(${p})`;
  const y = scrollY; if (Math.abs(y - y0) > 8) { cinta.classList.toggle('fuera', y > y0 && y > 200); y0 = y; } };
addEventListener('scroll', () => { if (!pide) { pide = true; requestAnimationFrame(mide); } }, { passive: true }); addEventListener('resize', mide); mide();
cinta.addEventListener('focusin', () => cinta.classList.remove('fuera'));

const co = $('#compartir'), di = $('#copiado'); co.hidden = false;
co.addEventListener('click', async () => {
  const url = $('link[rel=canonical]').href, title = $('h1').textContent;
  try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); di.textContent = 'Enlace copiado.'; } }
  catch (e) { if (e.name !== 'AbortError') di.textContent = 'No se pudo compartir. Copia el enlace: ' + url; }
});

const f = $('#resena');
if (f) f.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const b = f.querySelector('button'), s = f.querySelector('[role=status]'); b.disabled = true; s.className = ''; s.textContent = 'Enviando…';
  try {
    const r = await fetch('/api/resena', { method: 'POST', body: JSON.stringify({ slug: f.dataset.slug, mensaje: f.mensaje.value, nombre: f.nombre.value, web: f.web.value }) }), d = await r.json();
    s.textContent = r.ok ? 'Gracias por responder. Tu reflexión llegó y se publicará cuando la autora la apruebe.' : d.error; if (r.ok) { f.reset(); s.className = 'llego'; }
  } catch { s.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.'; }
  b.disabled = false;
});

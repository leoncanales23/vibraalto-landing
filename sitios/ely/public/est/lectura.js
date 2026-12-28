const f = document.getElementById('resena');
if (f) f.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const b = f.querySelector('button'), s = f.querySelector('[role=status]'); b.disabled = true; s.textContent = 'Enviando…';
  try {
    const r = await fetch('/api/resena', { method: 'POST', body: JSON.stringify({ slug: f.dataset.slug, mensaje: f.mensaje.value, nombre: f.nombre.value, web: f.web.value }) }), d = await r.json();
    s.textContent = r.ok ? 'Gracias. Tu reseña llegó y se publicará cuando la autora la apruebe.' : d.error; if (r.ok) f.reset();
  } catch { s.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.'; }
  b.disabled = false;
});

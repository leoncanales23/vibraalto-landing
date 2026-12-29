{
  // Datos del taller. Lo que quede vacío no se muestra.
  const CONTACTO = {
    whatsapp: '56950825788', // solo números, con 56 adelante
    instagram: 'https://www.instagram.com/taller.astorga/', // enlace completo
    direccion: '',
    horario: '',
  };

  // Trabajos reales del taller, con permiso del cliente y la patente tapada.
  // { titulo: 'Puerta trasera, Suzuki Swift', antes: '/est/trabajos/swift-antes.webp', despues: '/est/trabajos/swift-despues.webp' }
  const TRABAJOS = [];

  // Muestra del comparador: imágenes creadas con IA. Nunca aparece en el sitio público.
  const PUBLICO = location.hostname === 'astorga.vibraalto.cl';
  const MUESTRA = { titulo: 'Ejemplo creado con inteligencia artificial. Aquí irán los trabajos reales de Astorga.', antes: '/est/demo-antes.webp', despues: '/est/demo-despues.webp' };

  // El auto se ve desde arriba: la izquierda del dibujo es el lado del piloto.
  const LADO = {
    'Tapabarro delantero': 'M62 82L88 87L92 173L59 187Q50 132 62 82Z',
    'Puerta delantera': 'M58 192L91 180L102 227L102 282L56 282Q54 230 58 192Z',
    'Puerta trasera': 'M56 287L102 287L102 343L91 393L61 383Q55 335 56 287Z',
    'Tapabarro trasero': 'M61 389L90 400L88 466L65 473Q56 430 61 389Z',
  };
  const CENTRO = {
    'Parachoques delantero': 'M62 76Q150 10 238 76L212 83Q150 62 88 83Z',
    'Capó': 'M92 88Q150 68 208 88L204 172Q150 154 96 172Z',
    'Techo': 'M108 229Q150 219 192 229L192 341Q150 351 108 341Z',
    'Maletero': 'M95 399Q150 411 205 399L207 463Q150 479 93 463Z',
    'Parachoques trasero': 'M65 479L92 470Q150 486 208 470L235 479Q232 505 208 510Q150 520 92 510Q68 505 65 479Z',
  };
  const LUGARES = ['Mi domicilio', 'Mi lugar de trabajo', 'Necesito orientación'];
  const TIPOS = ['Desabolladura', 'Pintura', 'Parachoques', 'Restauración estética', 'No estoy seguro'];

  const $ = (id) => document.getElementById(id);
  const marcadas = new Set();
  const enlace = (texto) => `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(texto)}`;

  // Datos que la persona ya completó en el formulario, listos para el mensaje.
  const elegidos = (nombre) => [...document.querySelectorAll(`input[name=${nombre}]:checked`)].map((c) => c.value).join(', ');
  const valor = (id) => $(id).value.trim();
  const resumen = () => [
    ['Lugar del servicio', elegidos('lugar')],
    ['Comuna', valor('comuna')],
    ['Dirección o sector', valor('direccion')],
    ['Vehículo', valor('vehiculo')],
    ['Reparación', elegidos('tipo')],
    ['Partes dañadas', [...marcadas].join(', ')],
    ['Daño', valor('detalle')],
    ['Mi teléfono', valor('telefono')],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const saludo = (servicio) => `Hola Astorga, ${valor('nombre') ? `soy ${valor('nombre')} y ` : ''}quiero coordinar una visita${servicio ? ` por: ${servicio}` : ''}.`;

  // Botones de WhatsApp: al tocarlos llevan lo que ya esté escrito en el formulario.
  for (const a of document.querySelectorAll('[data-consulta]')) {
    const preparar = () => { a.href = enlace([saludo(a.dataset.consulta), ...resumen()].join('\n')); };
    preparar();
    a.addEventListener('click', preparar);
    a.target = '_blank';
    a.rel = 'noopener';
  }
  $('previa').hidden = Boolean(CONTACTO.whatsapp);
  if (CONTACTO.instagram) Object.assign($('instagram'), { href: CONTACTO.instagram, hidden: false, target: '_blank', rel: 'noopener' });
  const datos = [CONTACTO.direccion, CONTACTO.horario].filter(Boolean).join('. ');
  $('datos').textContent = datos;
  $('datos').hidden = !datos;

  // Comparador
  const trabajos = TRABAJOS.length || PUBLICO ? TRABAJOS : [MUESTRA];
  const mostrar = (i) => {
    const t = trabajos[i];
    Object.assign($('c-antes'), { src: t.antes, alt: `Antes. ${t.titulo}` });
    Object.assign($('c-despues'), { src: t.despues, alt: `Después. ${t.titulo}` });
    $('pie').textContent = t.titulo;
    [...$('proyectos').children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  };
  if (trabajos.length) {
    if (trabajos.length > 1) {
      trabajos.forEach((t, i) => {
        const b = document.createElement('button');
        const img = document.createElement('img');
        b.type = 'button';
        Object.assign(img, { src: t.despues, alt: t.titulo, loading: 'lazy' });
        b.append(img);
        b.addEventListener('click', () => mostrar(i));
        $('proyectos').append(b);
      });
    }
    mostrar(0);
    $('comparador').hidden = $('ayuda-comparador').hidden = false;
    $('corte').addEventListener('input', (e) => $('marco').style.setProperty('--corte', `${e.target.value}%`));
  }

  // Fotografías ampliadas
  const visor = $('visor');
  for (const b of document.querySelectorAll('[data-ampliar]')) {
    b.addEventListener('click', () => {
      Object.assign($('grande'), { src: b.dataset.ampliar, alt: b.querySelector('img').alt });
      visor.showModal();
    });
  }
  $('cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', (e) => { if (e.target === visor) visor.close(); });

  // Auto para marcar el daño
  const crearParte = (nombre, trazo, espejo) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const atributos = { d: trazo, class: 'parte', role: 'checkbox', tabindex: '0', 'aria-checked': 'false', 'aria-label': nombre };
    if (espejo) atributos.transform = 'matrix(-1 0 0 1 300 0)';
    for (const [k, v] of Object.entries(atributos)) p.setAttribute(k, v);
    const cambiar = () => {
      if (!marcadas.delete(nombre)) marcadas.add(nombre);
      p.setAttribute('aria-checked', String(marcadas.has(nombre)));
      $('marcado').textContent = marcadas.size ? [...marcadas].join(', ') : 'Todavía no marcas ninguna parte.';
    };
    p.addEventListener('click', cambiar);
    p.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cambiar(); }
    });
    $('partes').append(p);
  };
  for (const [nombre, trazo] of Object.entries(CENTRO)) crearParte(nombre, trazo, false);
  for (const [nombre, trazo] of Object.entries(LADO)) {
    crearParte(`${nombre} (lado piloto)`, trazo, false);
    crearParte(`${nombre} (lado copiloto)`, trazo, true);
  }

  // Formulario: arma el mensaje y abre WhatsApp
  const opciones = (caja, nombre, tipo, valores) => {
    for (const texto of valores) {
      const etiqueta = document.createElement('label');
      const entrada = Object.assign(document.createElement('input'), { type: tipo, name: nombre, value: texto });
      etiqueta.append(entrada, texto);
      $(caja).append(etiqueta);
    }
  };
  opciones('lugares', 'lugar', 'radio', LUGARES);
  opciones('tipos', 'tipo', 'checkbox', TIPOS);
  document.querySelector('input[name=lugar]').checked = true;
  const MAX_FOTOS = 6;
  const elegidas = () => [...$('fotos').files].slice(0, MAX_FOTOS);
  let miniaturas = [];
  $('fotos').addEventListener('change', () => {
    miniaturas.forEach((u) => URL.revokeObjectURL(u));
    miniaturas = elegidas().map((f) => URL.createObjectURL(f));
    $('miniaturas').replaceChildren(...miniaturas.map((u) => Object.assign(document.createElement('img'), { src: u, alt: '' })));
    avisar($('fotos').files.length > MAX_FOTOS ? `Se enviarán las primeras ${MAX_FOTOS} fotos.` : '');
  });
  const avisar = (texto) => { $('error').textContent = texto; $('error').hidden = !texto; };

  // Achica la foto antes de subirla. Al redibujarla también se pierde la ubicación que guarda el celular.
  const achicar = async (archivo) => {
    const url = URL.createObjectURL(archivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const escala = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.round(img.naturalWidth * escala);
      lienzo.height = Math.round(img.naturalHeight * escala);
      lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
      const foto = await new Promise((r) => lienzo.toBlob(r, 'image/jpeg', 0.8));
      if (!foto) throw new Error('No se pudo leer la foto');
      return foto;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  const subir = async (archivos) => {
    const datos = new FormData();
    for (const a of archivos) datos.append('foto', await achicar(a), 'foto.jpg');
    const r = await fetch('/fotos', { method: 'POST', body: datos, signal: AbortSignal.timeout?.(60000) });
    if (!r.ok) throw new Error(`Error ${r.status}`);
    return `${location.origin}/fotos/${(await r.json()).id}`;
  };

  $('pedido').addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) {
      e.target.setAttribute('aria-invalid', 'false');
      avisar('');
    }
  });
  $('pedido').addEventListener('submit', async (e) => {
    e.preventDefault();
    if ($('enviar').disabled) return;
    const obligatorios = [$('nombre'), $('comuna'), $('vehiculo')];
    const faltan = obligatorios.filter((c) => !c.value.trim());
    obligatorios.forEach((c) => c.setAttribute('aria-invalid', String(faltan.includes(c))));
    avisar(faltan.length ? `Falta completar: ${faltan.map((c) => c.labels[0].textContent.toLowerCase()).join(', ')}.` : '');
    if (faltan.length) {
      faltan[0].focus();
      return;
    }
    const fotos = elegidas();
    let enlaceFotos = '';
    if (fotos.length) {
      const texto = $('enviar').textContent;
      $('enviar').disabled = true;
      $('enviar').textContent = 'Subiendo fotos…';
      try {
        enlaceFotos = await subir(fotos);
      } catch {
        avisar('No pudimos subir las fotos. Adjúntalas tú en el chat de WhatsApp.');
      }
      $('enviar').disabled = false;
      $('enviar').textContent = texto;
    }
    const lineas = [
      saludo(),
      ...resumen(),
      fotos.length && (enlaceFotos ? `Fotos (${fotos.length}): ${enlaceFotos}` : 'Te envío las fotos por aquí.'),
    ].filter(Boolean);
    const url = enlace(lineas.join('\n'));
    // Después de subir fotos el navegador bloquearía una pestaña nueva, así que se abre en la misma.
    const ventana = fotos.length ? null : window.open(url, '_blank');
    if (ventana) ventana.opener = null; else location.href = url;
  });

  // En pantallas chicas el botón flotante se guarda mientras se ve otro botón igual, para no taparlo.
  if ('IntersectionObserver' in window) {
    const visibles = new Set();
    const vigia = new IntersectionObserver((cambios) => {
      for (const c of cambios) visibles[c.isIntersecting ? 'add' : 'delete'](c.target);
      document.querySelector('.flotante').classList.toggle('guardado', visibles.size > 0);
    });
    vigia.observe(document.querySelector('.dicho'));
    vigia.observe($('pedido'));
  }

  // El video parte solo al verse, salvo que la persona prefiera menos movimiento.
  const video = $('video');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) video.play().catch(() => {}); else video.pause();
    }, { threshold: 0.4 }).observe(video);
  }
}

{
  // Datos del taller. WhatsApp: solo números, con 56 adelante. Instagram: enlace completo.
  const CONTACTO = { whatsapp: '', instagram: '' };

  // El auto se ve desde arriba: la izquierda del dibujo es el lado del piloto.
  const LADO = {
    'Tapabarro delantero': 'M62 82L88 87L92 173L59 187Q50 132 62 82Z',
    'Puerta delantera': 'M58 192L91 180L102 227L102 282L56 282Q54 230 58 192Z',
    'Puerta trasera': 'M56 287L102 287L102 343L91 393L61 383Q55 335 56 287Z',
    'Tapabarro trasero': 'M61 389L90 400L88 466L65 473Q56 430 61 389Z',
  };
  const CENTRO = {
    'Parachoque delantero': 'M62 76Q150 10 238 76L212 83Q150 62 88 83Z',
    'Capó': 'M92 88Q150 68 208 88L204 172Q150 154 96 172Z',
    'Techo': 'M108 229Q150 219 192 229L192 341Q150 351 108 341Z',
    'Maletero': 'M95 399Q150 411 205 399L207 463Q150 479 93 463Z',
    'Parachoque trasero': 'M65 479L92 470Q150 486 208 470L235 479Q232 505 208 510Q150 520 92 510Q68 505 65 479Z',
  };
  const DANOS = ['Abolladura', 'Rayón', 'Pintura gastada', 'No estoy seguro'];
  const COMUNAS = ['Paine', 'Buin', 'Champa', 'Isla de Maipo', 'Otra comuna'];

  const $ = (id) => document.getElementById(id);
  const SVG = 'http://www.w3.org/2000/svg';
  const marcadas = new Set();

  const crearParte = (nombre, trazo, espejo) => {
    const p = document.createElementNS(SVG, 'path');
    const atributos = { d: trazo, class: 'parte', role: 'checkbox', tabindex: '0', 'aria-checked': 'false', 'aria-label': nombre };
    if (espejo) atributos.transform = 'matrix(-1 0 0 1 300 0)';
    for (const [k, v] of Object.entries(atributos)) p.setAttribute(k, v);
    const titulo = document.createElementNS(SVG, 'title');
    titulo.textContent = nombre;
    p.append(titulo);
    const cambiar = () => {
      if (!marcadas.delete(nombre)) marcadas.add(nombre);
      p.setAttribute('aria-checked', String(marcadas.has(nombre)));
      actualizar();
    };
    p.addEventListener('click', cambiar);
    p.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cambiar(); }
    });
    $('partes').append(p);
  };

  const crearOpciones = (destino, nombre, tipo, valores) => {
    for (const valor of valores) {
      const etiqueta = document.createElement('label');
      const entrada = document.createElement('input');
      Object.assign(entrada, { type: tipo, name: nombre, value: valor });
      etiqueta.append(entrada, valor);
      $(destino).append(etiqueta);
    }
  };

  const elegidos = (nombre) => [...document.querySelectorAll(`input[name=${nombre}]:checked`)].map((e) => e.value);

  const actualizar = () => {
    const lineas = ['Hola, quiero cotizar un trabajo de desabolladura y pintura.'];
    const vehiculo = $('vehiculo').value.trim();
    if (vehiculo) lineas.push(`Vehículo: ${vehiculo}`);
    if (marcadas.size) lineas.push(`Partes: ${[...marcadas].join(', ')}`);
    if (elegidos('dano').length) lineas.push(`Daño: ${elegidos('dano').join(', ')}`);
    if (elegidos('comuna').length) lineas.push(`Comuna: ${elegidos('comuna')[0]}`);
    const texto = lineas.join('\n');
    $('mensaje').textContent = texto;
    $('enviar').href = `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(texto)}`;
  };

  for (const [nombre, trazo] of Object.entries(CENTRO)) crearParte(nombre, trazo, false);
  for (const [nombre, trazo] of Object.entries(LADO)) {
    crearParte(`${nombre} (lado piloto)`, trazo, false);
    crearParte(`${nombre} (lado copiloto)`, trazo, true);
  }
  crearOpciones('danos', 'dano', 'checkbox', DANOS);
  crearOpciones('comunas', 'comuna', 'radio', COMUNAS);
  $('pedido').addEventListener('input', actualizar);
  $('pedido').addEventListener('submit', (e) => e.preventDefault());
  Object.assign($('enviar'), { target: '_blank', rel: 'noopener' });
  $('falta').hidden = Boolean(CONTACTO.whatsapp);
  if (CONTACTO.instagram) Object.assign($('instagram'), { href: CONTACTO.instagram, hidden: false, target: '_blank', rel: 'noopener' });
  actualizar();

  // El video parte solo al verse, salvo que la persona prefiera menos movimiento.
  const video = $('video');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const mirar = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) video.play().catch(() => {}); else video.pause();
    }, { threshold: 0.4 });
    mirar.observe(video);
  }
}

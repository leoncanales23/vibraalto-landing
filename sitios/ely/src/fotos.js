// Dirección fotográfica por historia. Una foto subida en el panel siempre reemplaza a esta.
// forma: v vertical, h horizontal, p panorámica. tono: tinte de fondo de la historia (ver estilo.css).
export const FOTOS = {
  'la-tierra-prometida': { forma: 'p', w: 1536, h: 864, anchos: [640, 1024, 1536], tono: 'dorado', alt: 'Dos personas caminan juntas por un sendero entre trigales, hacia un horizonte abierto al atardecer.',
    otra: { antes: 'Porque si miráramos los momentos', w: 1536, h: 864, anchos: [640, 1024], alt: 'Dos tazas y una servilleta sobre una mesa al aire libre, después de una conversación.' } },
  sincronias: { forma: 'v', w: 1024, h: 1280, anchos: [640, 1024], tono: 'azul', alt: 'Dos siluetas se cruzan en una calle mojada, al anochecer, vistas detrás de un vidrio con lluvia.' },
  'refugio-de-adolescentes': { forma: 'h', w: 1280, h: 1024, anchos: [640, 1024], tono: 'madera', alt: 'Una madre, de espaldas, se asoma en silencio a la puerta de una habitación.' },
  'a-las-3-de-la-tarde': { forma: 'v', w: 1024, h: 1280, anchos: [640, 1024], tono: 'sol', alt: 'Un reloj de pared marca las tres sobre una mesa con una taza y un teléfono, en una pieza con sol.' },
  'la-despedida': { forma: 'v', w: 1024, h: 1280, anchos: [640, 1024], tono: 'noche', alt: 'Dos amigos se abrazan de noche bajo la luz de una calle. Ella sonríe con los ojos cerrados.' },
  'a-salvo': { forma: 'h', w: 1280, h: 1024, anchos: [640, 1024], tono: 'lino', alt: 'Una mano descansa con calma sobre la espalda de alguien, en un abrazo.' },
  'la-mirada': { forma: 'p', w: 1280, h: 600, anchos: [640, 1024, 1280], tono: 'sombra', alt: 'Los ojos de un hombre que miran de frente, con calma.' },
  'ritual-silencioso': { forma: 'v', w: 1024, h: 1280, anchos: [640, 1024], tono: 'madera', alt: 'Una mujer se ajusta la muñequera sentada en la banca de un gimnasio vacío.' },
  'mi-pijama-y-yo': { forma: 'v', w: 1024, h: 1280, anchos: [640, 1024], tono: 'lino', alt: 'Una mujer en pijama, sin maquillaje, sonríe con una taza entre las manos al borde de la cama.' },
  'afuera-llueve': { forma: 'p', w: 1536, h: 864, anchos: [640, 1024, 1536], tono: 'azul', alt: 'Lluvia en la ventana de noche, las luces de un árbol de Navidad y un sillón con una manta.' },
};
export const SECCIONES = ['Pensamientos', 'Encuentros', 'Amor y vínculos', 'Vida cotidiana', 'Silencios', 'Reflexiones personales'];

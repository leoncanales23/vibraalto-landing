# Astorga, desabolladura y pintura automotriz

Sitio estático para `astorga.vibraalto.cl`. Cloudflare Pages: proyecto `astorga`, raíz `sitios/astorga`, salida `public`. Sin compilación ni dependencias. Para probar con fotos: `npx wrangler pages dev public --kv FOTOS`.

## Qué se edita

- `public/est/sitio.js`, arriba: `CONTACTO` (WhatsApp, Instagram, dirección, horario) y `TRABAJOS` (pares antes y después).
- Mientras `TRABAJOS` está vacío, el comparador muestra un ejemplo rotulado solo en las vistas previas. En `astorga.vibraalto.cl` no aparece.
- Mientras falta el WhatsApp, aparece el aviso «Vista previa».

- **Al cambiar cualquier archivo de `est/`, subir el número `?v=` en `index.html` y en `functions/fotos/`.** Los navegadores guardan esos archivos por horas; sin el número nuevo mezclan la página nueva con estilos viejos.

## Reglas del contenido

- Mensaje central: atención a domicilio. No asegurar que todo trabajo se hace en terreno; si necesita taller, decirlo.
- No publicar garantías, años de experiencia, certificaciones, precios ni opiniones sin confirmación del taller.
- Solo los cuatro servicios confirmados.
- Los trabajos deben ser reales, con permiso del cliente y la patente tapada.
- La portada y las fotos de servicios son de ambiente, creadas con IA; el pie de página lo dice.
- Las fotos del formulario se achican en el celular, se suben a `/fotos` (`functions/fotos/`, KV `FOTOS`), se ven en un enlace con código aleatorio y se borran solas a los 7 días. Si la subida falla, el mensaje sale igual y se pide adjuntarlas en el chat.

Colores: negro `#050505` (elegancia y autoridad), amarillo `#FFD400` (energía y carácter), plata `#C5C7CB` (precisión y calidad), blanco `#FFFFFF`.

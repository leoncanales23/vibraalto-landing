# Lo que no digo en voz alta

Sitio de textos con panel propio: https://ely.vibraalto.cl/lo-que-no-digo-en-voz-alta (panel en `/admin`).

Proyecto de Cloudflare Pages `ely-voz-alta`, con esta carpeta como raíz. Se publica al hacer merge a `main`. Los textos, reseñas y archivos viven en la base D1 `ely-voz-alta`; `src/semilla.json` solo se usa la primera vez y después manda lo que se edite en el panel.

- Las reseñas de lectores no aparecen hasta que la autora las aprueba.
- La clave la crea la autora con un enlace de un solo uso. Nadie más la conoce y se guarda solo su huella.
- Si la olvida: guardar en `ajustes`, clave `_invitacion`, el valor `sha256(código):vencimiento en ms` y enviarle `/admin#invitacion=código`.

## Diseño editorial

- `src/fotos.js`: foto, forma, tono y descripción de cada historia, y las seis secciones. Si la autora sube otra foto en el panel, manda la suya; si la quita, el texto queda sin foto.
- Las fotos de `public/est/fotos/` se crearon con inteligencia artificial y el pie de página lo dice mientras se usen, firmado por Lab VibraAlto.cl. No son personas reales. La excepción es `autora-640.webp`, foto entregada por la autora, con la patente difuminada. En `cierre-*.webp` esa misma foto lleva el paisaje ampliado con inteligencia artificial; la autora y la moto son las originales.
- La frase destacada de cada texto se guarda en `textos.frase` y el servidor la rechaza si no está escrita igual dentro del texto.
- La página no aparece en buscadores hasta que la autora lo activa en el panel (ajuste `buscadores`). Al activarlo se llena también `/sitemap.xml`.
- Animaciones solo con CSS, desactivadas con `prefers-reduced-motion`. Todo se lee sin JavaScript.
- Base ya creada: aplicar `migraciones/` antes de publicar el código que las usa.

Probar en local:

```bash
npx wrangler d1 execute ely-voz-alta --local --file schema.sql && npx wrangler pages dev
```

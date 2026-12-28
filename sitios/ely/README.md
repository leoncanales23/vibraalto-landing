# Lo que no digo en voz alta

Sitio de textos con panel propio: https://ely.vibraalto.cl/lo-que-no-digo-en-voz-alta (panel en `/admin`).

Proyecto de Cloudflare Pages `ely-voz-alta`, con esta carpeta como raíz. Se publica al hacer merge a `main`. Los textos, reseñas y archivos viven en la base D1 `ely-voz-alta`; `src/semilla.json` solo se usa la primera vez y después manda lo que se edite en el panel.

- Las reseñas de lectores no aparecen hasta que la autora las aprueba.
- La clave la crea la autora con un enlace de un solo uso. Nadie más la conoce y se guarda solo su huella.
- Si la olvida: guardar en `ajustes`, clave `_invitacion`, el valor `sha256(código):vencimiento en ms` y enviarle `/admin#invitacion=código`.

Probar en local:

```bash
npx wrangler d1 execute ely-voz-alta --local --file schema.sql && npx wrangler pages dev
```

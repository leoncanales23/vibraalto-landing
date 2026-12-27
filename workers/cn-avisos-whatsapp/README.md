# Avisos de despacho por WhatsApp

Cuando un pedido pagado de la tienda Shopify tiene seguimiento, avisa al cliente por la API oficial de WhatsApp. La venta y el pago siguen en la tienda.

**Estado: prueba.** Con `MODE = prueba` solo escribe a los números de `TEST_RECIPIENTS`; el resto queda como `simulado`.

Avisa solo si el pedido está pagado, no cancelado, va a un celular chileno, tiene un enlace https de seguimiento y trae el atributo `Avisos por WhatsApp` = `Sí`. Máximo un aviso por pedido; si Meta lo rechaza, se reintenta al siguiente cambio del pedido. Si el cliente responde BAJA, no se le escribe más. No guarda teléfonos ni nombres; del identificador del mensaje de Meta (que puede contener el teléfono) guarda solo una huella.

## Secretos (en Cloudflare, nunca en el repo ni en un chat)

| Nombre | De dónde sale |
|---|---|
| `SHOPIFY_WEBHOOK_SECRET` | Shopify → Configuración → Notificaciones → Webhooks |
| `WHATSAPP_TOKEN` | Meta → app → WhatsApp → API Setup |
| `PHONE_NUMBER_ID` | Meta → app → WhatsApp → API Setup (es el ID, no el teléfono) |
| `META_APP_SECRET` | Meta → app → Configuración → Básica |
| `META_VERIFY_TOKEN` | Texto largo inventado por ti; se repite en Meta |
| `TEST_RECIPIENTS` | Tu celular, por ejemplo `+569XXXXXXXX` |
| `PHONE_SALT` | Generado al crear el Worker. No cambiarlo: se perderían las bajas |

## Conexiones

- Shopify: webhooks **Cumplimiento de pedido** y **Actualización de pedido**, formato JSON, a `/shopify`.
- Meta: webhook a `/whatsapp`, campo `messages`.

## Plantilla para Meta

Nombre `pedido_en_camino`, categoría **Utilidad**, idioma **Español (CHL)**:

> Hola, tu pedido {{1}} ya va en camino. Síguelo aquí: {{2}}
> Si no quieres recibir más avisos, responde BAJA.

## Antes de pasar a `MODE = produccion`

Número propio, plantilla aprobada, casilla de aceptación publicada en la tienda, patente de alcoholes confirmada y autorización de León.

## Pruebas

```bash
node --test workers/cn-avisos-whatsapp/worker.test.mjs
```

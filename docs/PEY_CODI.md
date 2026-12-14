# Investigación Pey / CoDi para Nocturna

Fecha: 30 de noviembre de 2026 (America/Monterrey, UTC-6).
Fuentes: [docs.pey.mx](https://docs.pey.mx/), OpenAPI `https://docs.pey.mx/openapi.json` (versión 2026-10-20), [hackatonmexico.com/reglas](https://hackatonmexico.com/reglas) (actualizadas 4 nov 2026).

Esta nota separa lo **confirmado** (está en la doc o en el OpenAPI) de lo **asumido** (lo interpretamos nosotros para el modelo de negocio).

## 1. Contexto del hackatón

- Entregas cierran el **12 de diciembre de 2026 a las 23:59, hora de la Ciudad de México**.
- El proyecto debe **crear de verdad** al menos un cobro CoDi (QR, push o payment link) con la API de Pey y **reaccionar al estado** (por ejemplo con webhooks). Una simulación solo decorativa **no califica** para entregar.
- Tiene que funcionar en **producción**. Pey no tiene sandbox todavía.
- Contacto: ramon@pey.mx, hola@aibuilders.lat. Legal: legal@pey.mx.

## 2. Autenticación (confirmado)

- Base URL: `https://api.pey.mx` (solo producción).
- Auth: header `Authorization: Bearer <API_KEY>`. En el OpenAPI el esquema se llama `dev-PublicApiLambdaAuthorizer`, tipo HTTP Bearer.
- La API key se crea en el portal de Pey. No hay OAuth de organizador ni “Connect” tipo Stripe documentado.
- Un webhook URL por API key. El secreto y la URL se configuran en el portal, no por API.

## 3. Sandbox / pruebas (confirmado)

- No hay ambiente de pruebas. En la doc: “Pruebas: Próximamente”.
- Recomiendan probar en producción con montos chicos, por ejemplo **$0.01 MXN**, para ver el flujo real en una app de banco.
- Publican una CLABE de prueba de Pey: `012180015826225713`, titular Ramón Orraca Lascurain. Esos pagos **no se regresan**.
- El modo `PEY_MODE=mock` que armamos en el repo es **solo para demo local**. No sirve para la entrega oficial del hackatón.

## 4. Cómo se crea un cobro CoDi (confirmado)

### QR — `POST /codi/qr`

Cuerpo principal:

- `amount` (requerido): MXN, puede ser `0` para que el pagador ponga el monto. En Nocturna **nunca** vamos a mandar 0; el monto va fijo.
- `concept`: máximo 40 caracteres.
- `expiration`: segundos. `0` = no caduca. Si se pone, el mínimo es **360** (6 minutos). El QR **se puede pagar más de una vez** hasta que caduque. Hay que cumplir la venta una sola vez.
- `numRef`: 1 a 7 dígitos.
- `generateImage`: si es true, Pey devuelve `qrImage` (PNG en base64). Puede hacer más lenta la respuesta; alternativa: armar el QR en el cliente con `qrString`.
- `bankAccountId`: ULID de una cuenta registrada con `POST /bank-account` y `codiStatus: ACTIVE`. **Si se omite, el dinero llega a la cuenta CoDi ligada a la API key.**
- `metadata`: hasta 50 pares clave/valor escalares.

Respuesta 201: `id` (IDC de Banxico), `qrString`, `qrImage` opcional.

### Push — `POST /codi/pn`

- Requiere `amount` > 0 (máx. 1,000,000) y `phoneNumber` de 10 dígitos.
- `expiration` mínimo 360, default 360.
- También acepta `bankAccountId` y `metadata`.
- Respuesta: `transactionId` (ULID interno) y `codiId` (folio Banxico de 20 dígitos).

En el checkout de Nocturna usamos **QR**. El push queda disponible en el cliente por si más adelante se quiere mandar el cobro al celular.

### Consultar una transacción — `GET /transaction/{id}`

Estados: `PENDING` | `PAID`. Trae monto, `payableType` (`API_CODI_QR` | `API_CODI_PN` | `PAYMENT_LINK`), `payableId`, fechas, metadata.

También hay listados: `/transaction/codi/qr/{id}`, `/transaction/bank-account/{id}`, `/transaction/api-key`.

## 5. Cuentas de terceros / enrutar el pago (confirmado + asumido)

### Confirmado

- `POST /bank-account` registra una CLABE de 18 dígitos bajo **tu** API key: `alias`, `name`, `clabe`, `entity` (`BUSINESS` | `PERSON`), `taxId` (RFC) opcional.
- Estados de registro: `PENDING` → `PROCESSING` → `ACTIVE` o `ERROR`. Banxico puede tardar **hasta 5 días hábiles**. Solo `ACTIVE` puede recibir pagos. Pey avisa el cambio con webhook de cuenta bancaria.
- Si al crear el QR o el push mandas `bankAccountId`, el pago va a esa CLABE. Si no, va a la cuenta ligada a la API key.

### Asumido (es el modelo que implementamos)

- Cada organizador (bar/antro) da su CLABE y datos fiscales. Nocturna la registra con la API key de la plataforma. El checkout del boleto manda `bankAccountId` del organizador. Así el comprador le paga **directo al bar**, y el dinero no pasa por Nocturna.
- El cobro de comisión al cierre del evento **no** manda `bankAccountId` (o usa la cuenta de la plataforma). El organizador le paga a Nocturna.

No está documentado un flujo en el que cada organizador use su propia API key de Pey. Técnicamente se podría, pero hay un solo webhook por key y se parecería a revender el acceso a la API (eso las reglas del hackatón lo prohíben). **No vamos por ahí.**

## 6. Choque con las reglas del hackatón (riesgo abierto, importante)

En las reglas, está prohibido:

> (c) generar cobros a favor de cuentas que no sean las del titular de las credenciales.

También prohíben revender el acceso a la API o competir con el producto de Pey de generar cobros.

Sí permiten POS, sistemas de gestión y e-commerce que **integren** la API.

Registrar CLABEs de bares bajo la API key de Sergio y mandar `bankAccountId` **podría chocar** con el inciso (c), aunque el dinero no lo reciba Nocturna. Pey sí documenta `bankAccountId` para cuentas registradas, así que el mecanismo existe; no queda claro si esas cuentas tienen que ser del mismo titular legal.

**Hay que confirmarlo con legal@pey.mx / ramon@pey.mx antes de la entrega.** Si no se puede, las alternativas son: (1) que todos los cobros de demo/hackatón caigan en la cuenta de Sergio (el dinero sí pasaría por él, lo que Sergio no quiere en producción) o (2) pedir indicación oficial de cómo enrutar a un tercero sin romper la regla.

El código deja el enrutamiento listo, y en mock no hay dinero real.

## 7. Webhooks (confirmado)

- Un URL por API key, configurado en el portal.
- Firma: [Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks). Headers típicos: `webhook-id`, `webhook-timestamp`, `webhook-signature`. El secreto sale del portal.
- Tipos relevantes:
  - `codi.qr.payment_received` — un QR se puede pagar varias veces; cada pago trae su `transactionId`.
  - pago recibido por push notification.
  - actualizaciones de payment link.
  - cuenta bancaria actualizada (cuando pasa a `ACTIVE`).
- También se puede consultar el estado por polling (`GET /transaction/{id}` o listado del QR). En el checkout combinamos webhook + polling para no dejar al comprador esperando si el webhook se retrasa.

## 8. Modelo de negocio de Nocturna (decidido por Sergio; no está en Pey)

1. Al precio del boleto o bebida se le suma un cargo de servicio que paga el cliente.
2. El cliente paga el total con CoDi, directo a la CLABE del organizador.
3. Nocturna anota la comisión (ese cargo) por evento.
4. Cuando el evento cierra (terminó la fecha de fin, o el organizador lo cierra), el organizador debe pagarle a Nocturna la comisión acumulada con un QR CoDi desde el panel (“Pagar con CoDi”).
5. Hasta que Pey (o el mock) confirme ese pago, no puede publicar otro evento.
6. El organizador no pone un peso por adelantado. Se acepta el riesgo de impago; no hay cargo automático (CoDi no guarda tarjeta ni cobra solo).

CoDi **no** permite anclar una tarjeta ni cobrar en automático. Eso está alineado con lo que ya habíamos platicado.

## 9. Qué tiene que dar Sergio para pasar de mock a producción

- Cuenta Pey y `PEY_API_KEY`.
- `PEY_WEBHOOK_SECRET` y la URL del webhook (`https://<dominio>/api/payments/pey/webhook`) configurada en el portal.
- Cuenta CoDi / CLABE de la plataforma (la que recibe las comisiones).
- Confirmar con Pey si se pueden registrar CLABEs de organizadores bajo su key.
- Los organizadores: CLABE, nombre legal, tipo (persona o empresa) y RFC opcional. La activación en Banxico puede tardar días hábiles.
- Para la entrega del hackatón: un cobro real de prueba (aunque sea $0.01) y prueba de que el webhook o el status actualizaron el sistema.

## 10. Límites y detalles prácticos

- Concepto del QR: 40 caracteres. Vamos a recortar nombres largos de evento.
- `numRef` solo dígitos, máximo 7.
- Metadata: valores escalares, se guardan como string.
- Errores típicos: `NOT_FOUND`, `CALL_LIMIT_REACHED` (429).
- La comisión de Pey al parecer es 0% en CoDi (no hay fee de pasarela tipo Stripe en el OpenAPI de QR). El cargo que ve el cliente en Nocturna es solo la comisión de plataforma (regla del evento o 4% por defecto).

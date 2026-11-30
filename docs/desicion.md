# Registro de Decisiones Tecnicas · CRM Empresarial ROCAV (`Backend`)

Este documento resume el **por que** de cada decision estructural adoptada en `crm-empresarial-backend` y que alternativas fueron descartadas. Los documentos formales extensos residen en [`docs/adr/`](./adr/).

---

## 1. Arquitectura Cliente-Servidor en N-Capas (`3-Tier` + `jobs/`)
- **Decision:** Separar fisicamente la interfaz web (`crm-empresarial-frontend`) del servidor de aplicacion (`crm-empresarial-backend`), organizando el servidor en capas directas (`routes -> middlewares -> controllers -> services -> repositories` + `jobs` + `realtime`).
- **Por que descartamos Monolito acoplado:** Mezclar vistas y logica impide escalar independientemente la API/Workers y dificulta auditar fronteras limpias de codigo.
- **Por que descartamos Arquitectura Hexagonal pura:** ROCAV opera para **una sola empresa** sobre PostgreSQL 16 definitivo; multiplicar interfaces de puertos, adaptadores y mappers por cada tabla agrega codigo repetitivo innecesario sin beneficio real (criterio validado tambien con el profesor).
- **Por que descartamos Microservicios:** Una sola empresa necesita transacciones ACID inmediatas al cerrar o revertir ventas en Quetzales (`Q`) sin la complejidad ni costo de transacciones distribuidas (Sagas). La escalabilidad ante cargas masivas se resuelve de forma limpia con colas `BullMQ` en `src/jobs/`.
- **Referencia:** [`ADR-001`](./adr/ADR-001-arquitectura-cliente-servidor-n-capas.md).

## 2. Regla "CRM = Fuente de Verdad" y Libreria `exceljs` en las 4 Vias de Entrada
- **Decision:** Tratar a Bot/Webhook, Google Sheets (`Code.gs`), Excel (`.xlsx`) y CSV como canales unidireccionales de ingesta bajo control del CRM, procesando hojas `.xlsx` con `exceljs` y `.csv` con `csv-parse`.
- **Por que:** Evita que una recarga externa sobrescriba notas o retroceda etapas ya gestionadas por un vendedor, normaliza todo telefono a `+502` antes de cruzar duplicados y elimina las vulnerabilidades de `Prototype Pollution` / `ReDoS` presentes en el paquete `xlsx` de `npm`. Ademas, se bloquean archivos `.xlsm` con macros.
- **Referencia:** [`ADR-002`](./adr/ADR-002-ingesta-omnicanal-asincrona.md).

## 3. Precision Monetaria `Decimal(12,2)` y Bitacora `APPEND-ONLY` en PostgreSQL
- **Decision:** Usar `Decimal(12,2)` para todo valor en Quetzales (`GTQ`), restricciones `CHECK` en cierre ganado/perdido y trigger PostgreSQL que bloquea `UPDATE`/`DELETE` sobre `lead_activities`.
- **Por que:** La aritmetica binaria `Float` provoca descuadres de centavos al sumar y revertir comisiones/metas comerciales; y el trigger en base de datos garantiza auditoria historica inalterable incluso ante errores de capa superior.

## 4. Sesion con Cookies `HttpOnly` + Ticket Efimero en Memoria para `Socket.io`
- **Decision:** Emitir sesion en cookies `HttpOnly; Secure; SameSite=Strict` acompañadas de `X-CSRF-Token`, y autenticar el handshake WebSocket con un `ws-ticket` efimero de 30 segundos mantenido solo en memoria RAM.
- **Por que:** Elimina por completo la exposicion de tokens permanentes en `localStorage` frente a XSS, evita bloqueos de cookies de terceros mediante rewrite Same-Origin `/api/*` en Vercel y permite conexion `wss://` directa hacia el servidor sin pasar WebSockets por funciones serverless.
- **Referencia:** [`ADR-003`](./adr/ADR-003-tiempo-real-y-whatsapp.md).

## 5. Proveedor Dual de WhatsApp (`sandbox | cloud`) y Hashing Portable `bcryptjs`
- **Decision:** Implementar un contrato conmutable por `WHATSAPP_PROVIDER` con *kill-switch* productivo, y utilizar `bcryptjs` (`cost = 12`) + `jose`.
- **Por que:** Permite evaluar y demostrar el flujo completo de mensajeria, plantillas `{{variables}}` y respuestas en vivo sin depender de aprobacion comercial externa de Meta, manteniendo lista la salida real a Meta Cloud API; mientras que `bcryptjs` evita fallos de compilacion nativa `node-gyp` entre Windows local y contenedores Linux Alpine.

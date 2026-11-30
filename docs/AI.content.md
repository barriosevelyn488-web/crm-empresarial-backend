# Contexto Maestro para IA · CRM Empresarial ROCAV (`Backend`)

Este archivo provee el contexto completo de negocio, arquitectura y reglas operativas que todo agente o asistente de IA debe respetar al leer o modificar `crm-empresarial-backend`.

---

## 1. Dominio del Sistema y Modelo Empresarial
- **Organizacion:** **ROCAV** — operacion comercial centralizada para **una sola empresa** (*single-company*), estructurada internamente por equipos de ventas (`teams`) y asesores comerciales. No es una plataforma SaaS multi-empresa.
- **Repositorio par (Tier 1):** `crm-empresarial-frontend` (`React 19 + Vite + TypeScript + Tailwind CSS v4`).
- **Roles de negocio:** `ADMIN` (supervision global, ingesta omnicanal, CRUD de equipos/vendedores y metas) y `VENDEDOR` (ejecucion comercial diaria sobre su propia cartera).

## 2. Reglas de Localizacion para Guatemala (Inquebrantables)
1. **Moneda (`GTQ / Q`):** Todo monto monetario (`monto_estimado_q`, `monto_final_q`, metas e indicadores) se almacena y opera con precision decimal exacta `Decimal(12,2)` (`NUMERIC(12,2)` en PostgreSQL). Queda prohibido usar `Float` o `number` binario para acumulados contables.
2. **Telefonos (`E.164` `+502`):** Todo numero entrante se limpia y normaliza con `libphonenumber-js` usando region por defecto `GT` (`+502` cuando ingresan 8 digitos locales).
3. **Zona horaria:** `America/Guatemala` (`UTC-6`) en servidor Node.js, contenedores Docker y cortes de snapshots diarios.

## 3. Reglas Operativas Criticas del Dominio Comercial
1. **Ingesta Omnicanal (4 vias) y Regla "CRM = Fuente de Verdad":**
   - Canales soportados: (1) Bot/Webhook (`X-Integration-Key` SHA-256 + `X-Idempotency-Key`), (2) Google Sheets (`integrations/google-sheets/Code.gs`), (3) Excel moderno `.xlsx` con `exceljs` (bloqueando `.xlsm` con macros y prohibiendo `xlsx`), y (4) `.csv` con `csv-parse` y neutralizacion Anti-Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
   - Resolucion de duplicados por telefono canonico: **Fusionar** conserva intacto el `vendedor_id` actual y toda la bitacora previa (completando solo campos vacios/nulos sin retroceder etapas trabajadas); **Descartar** omite el registro dejando traza en el lote.
   - Reparto de prospectos nuevos: **Round-Robin** equitativo sobre vendedores activos (`is_active = true`) con puntero persistente, **Lote a un vendedor** o **Columna del archivo** con *fallback* configurable.
2. **Embudo Kanban de 5 Etapas y Reversion Contable:**
   - Etapas fijas: `NUEVO`, `CONTACTADO`, `NEGOCIACION`, `CERRADO_GANADO`, `CERRADO_PERDIDO`.
   - Solo suma a la meta cumplida al pasar a `CERRADO_GANADO` con `monto_final_q > 0`.
   - Si un prospecto retrocede desde `CERRADO_GANADO` hacia otra etapa, el servicio revierte/resta transaccionalmente ese cierre y monto del acumulado del periodo y graba el evento en la bitacora.
   - Pasar a `CERRADO_PERDIDO` exige `motivo_perdida` obligatorio.
3. **Bitacora Inmutable (`APPEND-ONLY`):** La tabla `lead_activities` registra toda accion comercial y esta protegida en PostgreSQL contra `UPDATE` y `DELETE`.
4. **Baja Controlada de Vendedores (`3.2`):** Prohibido desactivar a un vendedor dejando prospectos abiertos huerfanos; la transaccion exige reasignarlos (por `Round-Robin` o manual) e invalida de inmediato sus sesiones HTTP y conexiones WebSocket.
5. **Metas, Semaforo y Alertas (`2.1`, `3.2`, `3.3`):**
   - Metas semanales/mensuales prorrateadas en `5` o `6` dias habiles: **Verde** `>= 80%`, **Amarillo** `50% - 79%`, **Rojo** `< 50%`.
   - Alerta automatica de bajo rendimiento en `3.3`: `3` dias habiles cerrados consecutivos en Rojo o cierre semanal `< 50%`.
6. **WhatsApp Conmutable (`2.3`) y Tiempo Real:**
   - `WHATSAPP_PROVIDER=sandbox|cloud` con respeto de ventana de 24 horas en Cloud, plantillas con variables `{{nombre_lead}}`, `{{vendedor}}`, `{{empresa}}` y *kill-switch* productivo.
   - Notificaciones en vivo (`Socket.io`) para los 4 eventos exactos: `LEAD_ASIGNADO`, `META_ACTUALIZADA`, `LOGRO_DESBLOQUEADO`, `MENSAJE_WHATSAPP_RECIBIDO`.
7. **Gamificacion Determinista (`2.4`) y Cero Emojis:**
   - 5 insignias automaticas (*Primer Cierre*, *Meta Diaria al 100%*, *Racha de 5 dias en Verde*, *Respuesta Rapida*, *Top Vendedor Semanal*) representadas en Frontend con iconos 100% SVG.
   - **Politica estricta Cero Emojis Unicode** en codigo, respuestas de API, logs, commits y documentacion.

## 4. Exclusiones Explicitas de `v1`
- Facturacion electronica FEL / contabilidad formal.
- Envio o almacenamiento de archivos multimedia pesados por WhatsApp.
- Chatbots autonomos con IA (solo se provee el webhook seguro de recepcion).
- Arquitectura multi-empresa (*multi-tenant*).

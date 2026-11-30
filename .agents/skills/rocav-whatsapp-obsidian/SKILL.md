---
name: rocav-whatsapp-obsidian
description: Gobierna el conector dual de WhatsApp (sandbox y cloud, ventana de 24h y variables dinamicas) y el protocolo seguro de sincronizacion con los vaults de Obsidian cuando la usuaria lo solicite.
---

# Skill: Conector WhatsApp Dual y Sincronizacion Obsidian ROCAV

## 1. Protocolo del Canal WhatsApp (`2.3`)
- **Conmutacion por entorno (`WHATSAPP_PROVIDER`):** Operar en modo `sandbox` (simulador interactivo determinista para pruebas y demos) o `cloud` (Meta Graph API oficial) sin ensuciar controladores HTTP.
- **Seguridad Productiva:** Mantener activo el *kill-switch* en `src/config/env.ts` que impide arrancar en produccion con `sandbox` accidental, y validar `X-Hub-Signature-256` (`HMAC-SHA256` + `timingSafeEqual`) en el Webhook.
- **Regla de 24 Horas y Plantillas:** Fuera de las 24 horas desde el ultimo mensaje entrante del prospecto, exigir plantilla aprobada e interpolar de forma segura `{{nombre_lead}}`, `{{vendedor}}` y `{{empresa}}` (`ROCAV`).

## 2. Protocolo de Sincronizacion con Obsidian
- **Autorizacion explicita obligatoria:** Nunca escribir, crear carpetas ni modificar notas en los vaults de Obsidian sin que la usuaria lo pida y confirme expresamente.
- **Respeto de estructura y privacidad (`data-shield`):** Usar exclusivamente la organizacion existente del vault (`Programacion/` o `Ventas-Trabajo/`) y jamas incluir contrasenas, llaves `API_KEY`, tokens ni telefonos/correos reales de clientes.

# Documentacion Oficial del Servidor · CRM Empresarial ROCAV (`crm-empresarial-backend`)

Bienvenido al centro documental de `crm-empresarial-backend` (**Tier 2 · Servidor de Aplicacion en N-Capas y Colas Asincronas**). Toda la documentacion viva del proyecto se mantiene organizada dentro de esta carpeta `docs/` para conservar limpia la raiz del repositorio.

---

## Indice de Documentos Obligatorios

| Archivo | Proposito Principal |
| :--- | :--- |
| [`readme.md`](./readme.md) | Indice navegable y descripcion ejecutiva de la carpeta `docs/` del Backend. |
| [`AI.content.md`](./AI.content.md) | Contexto operativo maestro para asistentes de IA: dominio comercial ROCAV, reglas de Guatemala (`GTQ`, `+502`, `America/Guatemala`) y limites de alcance. |
| [`architecture.md`](./architecture.md) | Diseno Cliente-Servidor en N-Capas (`3-Tier` + `jobs/`), flujo de dependencias, estructura de carpetas y contratos con PostgreSQL 16 y Redis 7. |
| [`stack-tech.md`](./stack-tech.md) | Lenguajes, versiones exactas, catalogo de librerias reales verificadas en `npm` y herramientas de calidad/despliegue. |
| [`security.md`](./security.md) | Matriz de controles OWASP Top 10, sesion `HttpOnly` + `CSRF`, aislamiento RBAC Anti-IDOR, `+502` y proteccion Anti-CSV Formula Injection. |
| [`desicion.md`](./desicion.md) | Justificacion tecnica de cada decision tomada y motivos de descarte (Monolito, Hexagonal, Microservicios, `xlsx`, etc.), vinculada a [`adr/`](./adr/). |
| [`task.md`](./task.md) | Estado del modulo actual, resultados de pruebas de codigo, sincronizacion con Git/Obsidian y bitacora de observaciones/automatizacion para el PDF final. |

---

## Subdirectorios Complementarios en `docs/`

- [`adr/`](./adr/): Registros formales de Decisiones de Arquitectura (`ADR-001` N-Capas, `ADR-002` Ingesta Omnicanal, `ADR-003` Tiempo Real y WhatsApp).
- [`templates/`](./templates/): Plantilla oficial sintetica [`plantilla_importacion_leads_gt.csv`](./templates/plantilla_importacion_leads_gt.csv) para carga masiva de prospectos en Guatemala.

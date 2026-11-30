---
name: rocav-docs-auditor
description: Mantiene sincronizados los 7 documentos oficiales dentro de la carpeta docs/ (readme.md, AI.content.md, architecture.md, stack-tech.md, security.md, desicion.md y task.md) con el codigo real y prepara el PDF de observaciones y automatizacion fuera de Git.
---

# Skill: Gobierno Documental en `docs/` y Reporte PDF ROCAV

## 1. Estructura Obligatoria en `docs/`
En la raiz del repositorio solo permanece `README.md` como portada. Toda la documentacion viva del proyecto se mantiene dentro de `docs/`:
- `docs/readme.md`: Indice central y descripcion general del repositorio y su documentacion.
- `docs/AI.content.md`: Contexto maestro del dominio ROCAV, reglas de Guatemala (`+502`, `GTQ`, `America/Guatemala`) y fronteras para asistentes de IA.
- `docs/architecture.md`: Diseno Cliente-Servidor en N-Capas, responsabilidades por carpeta y flujo de datos.
- `docs/stack-tech.md`: Lenguajes, versiones exactas, librerias verificadas en `npm` y herramientas de pruebas/despliegue.
- `docs/security.md`: Controles OWASP Top 10, autenticacion con cookies `HttpOnly` + `CSRF`, aislamiento RBAC Anti-IDOR y sanitizacion de archivos.
- `docs/desicion.md`: Registro razonado de decisiones tecnicas y alternativas descartadas.
- `docs/task.md`: Modulo en curso, resultados de `lint/typecheck/test/audit`, estado de sincronizacion con Git/Obsidian y bitacora de puntos para el PDF ejecutivo.

## 2. Reglas de Calidad Documental
- **Cero deriva (*doc-drift*):** Actualizar `docs/task.md` y los documentos afectados al cierre de cada modulo antes de abrir Pull Request.
- **Cero emojis y cero secretos:** Prohibido usar emojis Unicode o exponer credenciales reales.
- **PDF de Observaciones y Automatizacion:** Consolidar en un PDF limpio las configuraciones operativas externas a Git (variables en Vercel/Railway, Webhook de Meta, disparadores de Google Apps Script `Code.gs`, colas Redis y automatizaciones futuras).

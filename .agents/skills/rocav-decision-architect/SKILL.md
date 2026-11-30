---
name: rocav-decision-architect
description: Evalua decisiones tecnicas del CRM Empresarial ROCAV, define que modulos criticos se construyen desde cero con logica determinista (reversion en Q, +502, Round-Robin, bloqueo optimista e insignias SVG) y mantiene docs/desicion.md y docs/architecture.md al dia.
---

# Skill: Arquitectura y Decisiones Tecnicas ROCAV

## Proposito
Guiar la toma de decisiones de ingenieria del Sistema Integral de Gestion Comercial ROCAV para una sola empresa en Guatemala, evitando sobreingenieria y blindando la integridad comercial y contable.

## Reglas de Evaluacion
1. **Arquitectura N-Capas (3-Tier + Colas):** Respetar el flujo unidireccional `routes -> middlewares -> controllers -> services -> repositories` + `jobs` + `realtime`. Rechazar patrones Hexagonales redundantes o Microservicios.
2. **Construccion Determinista Desde Cero (Core de Negocio):**
   - ** precision en Quetzales (`GTQ / Q`):** Todo calculo comercial usa `Decimal(12,2)` exacto y transacciones ACID (`$transaction` + `FOR UPDATE`), incluyendo reversion automatica al retroceder desde `CERRADO_GANADO`.
   - **Deduplicacion y Reparto (`+502`):** Cruce canonico `E.164` (`CRM = Fuente de Verdad`), fusion sin pisar `vendedor_id` ni bitacora, y anillo `Round-Robin` con cursor persistente sobre asesores activos.
   - **Insignias Deterministas:** Evaluacion automatica de las 5 insignias SVG sobre metricas reales sin intervencion manual ni emojis Unicode.
3. **Trazabilidad Documental:** Cada cambio estructural o descarte de libreria/patron debe quedar justificado en `docs/desicion.md` y reflejado en `docs/architecture.md`.

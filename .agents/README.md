# Catalogo de Agentes Especializados · CRM Empresarial ROCAV

Este directorio agrupa las definiciones y *skills* operativas del proyecto para mantener separadas las responsabilidades tecnicas sin contaminar la raiz del repositorio:

1. **`rocav-decision-architect`** (`skills/rocav-decision-architect/SKILL.md`): Evalua decisiones arquitectonicas, blinda los modulos construidos desde cero (calculos exactos en `GTQ`, deduplicacion `+502`, `Round-Robin`, reversion contable e insignias deterministas) y mantiene `docs/desicion.md` + `docs/architecture.md`.
2. **`rocav-whatsapp-obsidian`** (`skills/rocav-whatsapp-obsidian/SKILL.md`): Audita la integracion dual de WhatsApp (`sandbox | cloud`, ventana de 24h, plantillas `{{nombre_lead}}`, `{{vendedor}}`, `{{empresa}}`) y gobierna la sincronizacion bajo autorizacion con los vaults de Obsidian sin exponer secretos.
3. **`rocav-docs-auditor`** (`skills/rocav-docs-auditor/SKILL.md`): Mantiene al dia los 7 documentos dentro de `docs/` (`readme.md`, `AI.content.md`, `architecture.md`, `stack-tech.md`, `security.md`, `desicion.md`, `task.md`) sincronizados con cada rama y prepara el PDF de observaciones y puntos de automatizacion externos a Git.

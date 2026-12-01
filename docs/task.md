# Control de Avance, Pruebas, Sincronizacion y Automatizacion · ROCAV (`Backend`)

Este archivo registra el estado real del modulo en construccion, las validaciones ejecutadas, la sincronizacion con Git/Obsidian y los puntos operativos que alimentaran el **PDF de Observaciones y Automatizacion fuera de Git**.

---

## 1. Estado Actual por Modulo / Paso

| Paso | Modulo / Rama | Estado | Resumen de Alcance |
| :---: | :--- | :--- | :--- |
| **Base** | `main` / `develop` (`D1-1`) | **Completado** | Estructura N-Capas Express 5 + TS estricto, `env.ts` Zod con kill-switch, Helmet/CORS/RateLimit, OpenAPI 3.1 (`/api/docs`), `/api/v1/health`, `Code.gs`, plantilla CSV `+502` y Docker Compose (`PG16 + Redis 7`). |
| **Paso 1** | `docs/rocav-living-docs-and-agents` | **Completado** | Creacion de carpeta documental completa `docs/` (`readme.md`, `AI.content.md`, `architecture.md`, `stack-tech.md`, `security.md`, `desicion.md`, `task.md`) y organizacion de los 3 agentes especializados en `.agents/`. |
| **Paso 2** | `feat/db-and-repositories` | **Completado** | Esquema Prisma completo (`teams`, `users`, `refresh_tokens`, `integration_keys`, `round_robin_cursors`, `leads`, `lead_activities`, `csv_import_batches`, `csv_import_conflicts`, `quick_replies`, `whatsapp_messages`, `sales_goals`, `daily_goal_snapshots`, `achievements`, `user_achievements`, `notifications`), migracion SQL con `CHECK`s en `GTQ`, trigger `APPEND-ONLY`, indice `GIN` trigrama, repositorios Anti-IDOR y `prisma/seed.ts` idempotente de Guatemala (`+502`, `Q`). |
| **Paso 3** | `feat/auth-rbac-teams` | **Siguiente** | Login `bcryptjs`, cookies `HttpOnly` + `CSRF`, `ws-ticket`, aislamiento RBAC Anti-IDOR y CRUD de equipos/vendedores (`3.2`) con baja controlada sin huerfanos. |
| **Paso 4** | `feat/leads-and-omnichannel` | **Pendiente** | Ingesta 4 vias (`Bot`, `Sheets`, `Excel .xlsx`, `CSV`), `Fusionar`/`Descartar`, 3 repartos (`Round-Robin` persistente), Kanban 5 etapas con reversion en `Q`, edicion inline y Semaforo (`2.1`). |
| **Paso 5** | `feat/whatsapp-gamification-reports` | **Pendiente** | WhatsApp dual (`sandbox | cloud`) + plantillas `{{variables}}`, motor determinista de 5 insignias y reportes globales (`3.3`) con alerta de bajo rendimiento. |
| **Paso 6** | `chore/ci-cd-and-final-audit` | **Pendiente** | Workflow `.github/workflows/ci.yml`, auditoria integral de los 9 pilares y emision del PDF final de observaciones y automatizacion. |

---

## 2. Evidencia de Pruebas y Seguridad (Ultima Corrida Verificada)

- `npm run prisma:seed` (doble corrida idempotente): **PASS** (`2` equipos, `5` usuarios, `15` prospectos empresariales `+502` en `GTQ`, `5` insignias SVG y `4` respuestas rapidas).
- `npm run lint`: **PASS** (`0` errores, `0` warnings en `src/`, `tests/` y `prisma/`, prohibido `any`).
- `npm run typecheck`: **PASS** (`tsc --noEmit` limpio en modo estricto).
- `npm run test`: **PASS** (`11/11` pruebas reales en `health.test.ts` y `database-invariants.test.ts`: validacion `+502`, escudo Anti-Formula Injection, `CHECK`s contables `CERRADO_GANADO`/`CERRADO_PERDIDO`, trigger `APPEND-ONLY` sobre `lead_activities`, aislamiento Anti-IDOR RBAC y desbloqueo idempotente de insignias).
- `npm run build`: **PASS** (compilacion limpia en `dist/`).
- `npm audit --omit=dev --audit-level=high`: **PASS** (`0` vulnerabilidades altas o criticas).

### Credenciales Sinteticas de Desarrollo (`prisma/seed.ts` · Solo Local/Demo)
- **Administrador:** `evelyn@rocav.com.gt` / `RocavAdmin2026!`
- **Vendedores activos:** `carlos.morales@rocav.com.gt` (`5d`), `maria.ixquiac@rocav.com.gt` (`6d`, racha 4 verdes), `diego.mazariegos@rocav.com.gt` (`5d`, alerta 3 rojos) / `RocavVentas2026!`
- **Vendedor inactivo historico:** `luis.estrada@rocav.com.gt` (`is_active = false`, conserva cierres historicos en `Q`).

---

## 3. Sincronizacion con Git y Obsidian

- **GitHub (`barriosevelyn488-web/crm-empresarial-backend`):**
  - `main` y `develop` publicados con commit fundacional `278c208`.
  - Rama activa: `docs/rocav-living-docs-and-agents`.
- **Obsidian Vault (`Programacion/` y `Ventas-Trabajo/`):**
  - Estado: **En espera de solicitud explicita de la usuaria** (regla obligatoria: preguntar siempre antes de escribir en cualquier vault y nunca incluir secretos, tokens ni credenciales).

---

## 4. Bitacora Acumulada para el PDF de Observaciones y Puntos de Automatizacion (Fuera de Git)

Estos puntos no viven como codigo ejecutable dentro de Git o requieren configuracion externa en despliegue, por lo que se consolidaran en el PDF tecnico final:
1. **Variables de Entorno Reales en Nube (Railway / Render + Neon/Supabase):** Generacion criptografica de `JWT_ACCESS_SECRET`, `CSRF_SECRET`, `WS_TICKET_SECRET` (`>= 64` hex chars), configuracion de `DATABASE_URL` (pooler) vs. `DIRECT_URL` (migraciones) y `REDIS_URL`.
2. **Automatizacion Google Sheets (`Code.gs`):** Configuracion de `ScriptProperties` (`CRM_API_BASE_URL`, `CRM_INTEGRATION_KEY`) e instalacion del *Installable Trigger* (`onEdit` / `onFormSubmit` o por lotes cada 5 minutos) dentro de Google Workspace.
3. **Automatizacion de Bot Externo / n8n / Formularios Web:** Formato del payload HTTP `POST /api/v1/integrations/bot/leads`, rotacion segura de `X-Integration-Key` y generacion de `X-Idempotency-Key` para evitar prospectos duplicados ante reintentos de red.
4. **Configuracion de Meta WhatsApp Cloud API en Produccion:** Registro del Webhook HTTPS publico (`/api/v1/webhooks/whatsapp`), `WHATSAPP_VERIFY_TOKEN`, secreto `WHATSAPP_APP_SECRET` para validacion `X-Hub-Signature-256` y alta de plantillas HSM aprobadas fuera de la ventana de 24h.
5. **Corte Diario Automatico (`America/Guatemala`):** Ejecucion programada de cierre de `daily_goal_snapshots` a medianoche local para evaluar sin falsos positivos la alerta de `3` dias habiles cerrados consecutivos en Rojo (`3.3`) y el ranking semanal (`Top Vendedor Semanal`).

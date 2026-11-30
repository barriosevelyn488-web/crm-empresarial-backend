# Arquitectura del Servidor · CRM Empresarial ROCAV (`crm-empresarial-backend`)

El backend implementa el **Nivel 2 (Tier 2)** de una **Arquitectura Cliente-Servidor Desacoplada en N-Capas (`3-Tier`)** apoyada por colas de trabajo asincronas en **BullMQ (Redis 7)** y persistencia relacional en **PostgreSQL 16 (Prisma v6)**.

---

## 1. Vista General de los 3 Niveles y Flujo Interno de Capas

```mermaid
flowchart TD
    Tier1["Tier 1: Cliente Web SPA (crm-empresarial-frontend) / Conectores Externos"] --> Routes["Capa 1 · Routes (/api/v1/* + /api/docs)"]
    Routes --> MW["Capa Transversal · Middlewares (RequestId, Helmet, CORS, RateLimit, Auth, CSRF, RBAC, Zod)"]
    MW --> Controllers["Capa 2 · Controllers (Orquestacion HTTP pura: codigos 200/201/4xx/5xx)"]
    Controllers --> Services["Capa 3 · Services (Reglas de Negocio ROCAV, +502, GTQ y Transacciones)"]
    Services --> Repos["Capa 4 · Repositories (Consultas parametrizadas Prisma y bloqueos ACID)"]
    Services --> Jobs["Cola Asincrona · Jobs BullMQ (Importaciones Excel/CSV y rafagas Bot/Sheets)"]
    Services --> Realtime["Tiempo Real · Socket.io (Salas user:{id} y role:admin)"]
    Repos --> PG[("Tier 3 · PostgreSQL 16")]
    Jobs --> Redis[("Tier 3 · Redis 7")]
    Realtime --> Redis
    Jobs --> Repos
```

---

## 2. Reglas de Frontera entre Carpetas (`src/`)

| Carpeta | Responsabilidad | Restriccion Estricta |
| :--- | :--- | :--- |
| `src/config/` | Validacion `Zod` de entorno (`env.ts`), singletons de PostgreSQL (`database.ts`) y Redis (`redis.ts`), `helmet.ts`, `cors.ts` y OpenAPI 3.1 (`swagger.ts`). | Sin logica de dominio comercial. |
| `src/middlewares/` | Trazabilidad (`X-Request-Id`), `rate-limit`, validacion declarativa `Zod`, autenticacion por cookie `HttpOnly`, `CSRF`, aislamiento RBAC y manejador global de errores. | Sin consultas SQL/Prisma directas de negocio. |
| `src/routes/` | Declaracion de endpoints versionados bajo `/api/v1` y registro de contratos OpenAPI. | Prohibido incluir logica condicional de negocio. |
| `src/controllers/` | Lectura de entrada ya validada, invocacion al `Service` correspondiente y formateo uniforme de respuesta HTTP. | Prohibido importar `PrismaClient` o calcular reglas en `Q`. |
| `src/services/` | Reglas comerciales de ROCAV: deduplicacion `+502`, `Round-Robin`, cierre/reversion en `Q`, metas/semaforo, WhatsApp dual e insignias deterministas. | Prohibido acoplarse a `req` o `res` de Express. |
| `src/repositories/` | Unica capa autorizada para ejecutar consultas y transacciones sobre `PrismaClient` aplicando siempre el filtro Anti-IDOR (`vendedorId`) cuando el actor es `VENDEDOR`. | Prohibido emitir respuestas HTTP. |
| `src/jobs/` | Definicion de colas y procesadores `BullMQ` para lotes `.xlsx`/`.csv` y sincronizaciones externas sin bloquear el Event Loop HTTP. | Reutiliza `services/` y `repositories/`. |
| `src/realtime/` | Pasarela `Socket.io` autenticada en memoria (`ws-ticket`) y segmentada en salas `user:{userId}` y `role:admin`. | Nunca difunde datos de un asesor a otro asesor. |
| `src/utils/` | Jerarquia `AppError`, logger estructurado `pino` con redaccion de secretos, normalizador `+502` y sanitizador anti-formulas. | Funciones puras y transversales. |

---

## 3. Componentes Fuera de `src/`

- `prisma/schema.prisma` y `prisma/migrations/`: Esquema relacional en 3NF, restricciones `CHECK` contables y trigger `APPEND-ONLY` sobre `lead_activities`.
- `integrations/google-sheets/Code.gs`: Conector seguro de Google Apps Script que consume `/api/v1/integrations/sheets/sync` usando `ScriptProperties`.
- `docs/templates/plantilla_importacion_leads_gt.csv`: Plantilla oficial para importacion limpia de contactos.
- `tests/`: Suites unitarias y de integracion real (`Vitest + Supertest`) contra contenedores `PostgreSQL 16` y `Redis 7`.

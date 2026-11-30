# Stack Tecnologico y Herramientas · CRM Empresarial ROCAV (`Backend`)

Todas las dependencias de `crm-empresarial-backend` fueron verificadas en el registro oficial de `npm`, priorizando licencias permisivas (`MIT`, `ISC`, `Apache-2.0`), compatibilidad multiplataforma (`Windows + Docker Linux Alpine`) y `0` vulnerabilidades altas o criticas en produccion.

---

## 1. Lenguajes y Motores Base

| Componente | Version | Uso en el Proyecto |
| :--- | :--- | :--- |
| **TypeScript** | `^5.9.x` (`strict: true`) | Lenguaje principal con `noUncheckedIndexedAccess`, `noImplicitOverride` y prohibicion de `any`. |
| **Node.js** | `>= 20.11.0` (probado en `v24.x` / LTS) | Entorno de ejecucion del servidor HTTP, WebSockets y workers de colas. |
| **PostgreSQL** | `16-alpine` | Base de datos relacional transaccional (`Decimal(12,2)`, triggers e indices compuestos/`GIN`). |
| **Redis** | `7-alpine` (`--appendonly yes`) | Respaldo de colas `BullMQ`, llaves de idempotencia y adaptador horizontal de `Socket.io`. |
| **SQL (DDL)** | PostgreSQL 16 | Migraciones versionadas, restricciones `CHECK` de cierre e inmutabilidad `APPEND-ONLY`. |

---

## 2. Librerias de Ejecucion (Produccion)

| Paquete | Version | Proposito Tecnico |
| :--- | :--- | :--- |
| `express` | `^5.1.0` | Framework HTTP minimalista con soporte nativo de promesas en middlewares y rutas. |
| `@prisma/client` | `6.19.3` | Cliente ORM tipado con consultas parametrizadas y transacciones interactivas ACID. |
| `zod` | `^4.3.6` | Validacion estricta de payloads HTTP, parametros y variables de entorno (`env.ts`). |
| `@asteasolutions/zod-to-openapi` + `swagger-ui-express` | `^9.1.0` / `^5.0.1` | Generacion viva de especificacion **OpenAPI 3.1.0** servida en `/api/docs` y `/api/docs.json`. |
| `helmet` + `cors` + `express-rate-limit` + `cookie-parser` | `^8.1.0` / `^2.8.5` / `^8.3.0` / `^1.4.7` | Endurecimiento HTTP OWASP, lista blanca de origenes, control de abuso y lectura de cookies `HttpOnly`. |
| `bcryptjs` + `jose` | `^3.0.3` / `^6.2.2` | Hashing portable de contrasenas (`cost = 12`) y firma/verificacion criptografica de tokens `HS256` y `ws-ticket`. |
| `libphonenumber-js` | `^1.12.38` | Validacion y normalizacion canonica de numeros telefonicos de Guatemala a `E.164` (`+502`). |
| `multer` + `exceljs` + `csv-parse` | `^2.1.1` / `^4.4.0` / `^6.1.0` | Carga controlada y lectura por *streaming* de archivos `.xlsx` y `.csv` sin vulnerabilidades `xlsx`. |
| `bullmq` + `ioredis` | `^5.71.0` / `^5.10.0` | Colas de trabajo asincronas con reintentos exponenciales y cliente Redis de alto rendimiento. |
| `socket.io` + `@socket.io/redis-adapter` | `^4.8.3` / `^8.3.0` | Servidor de eventos en tiempo real por salas RBAC preparado para multiples instancias. |
| `pino` + `pino-http` | `^10.3.1` / `^11.0.0` | Logging JSON estructurado de baja latencia con redaccion automatica de credenciales. |

---

## 3. Calidad, Pruebas y Despliegue

- **Linter y Compilador:** `eslint` (`^9.x`) + `typescript-eslint` + `tsc --noEmit`.
- **Suite de Pruebas:** `vitest` + `supertest` ejecutando pruebas reales contra PostgreSQL y Redis.
- **Contenedores Locales:** `docker-compose.yml` orquestando `crm_empresarial_pg` y `crm_empresarial_redis` con `healthcheck`.
- **Overrides de Seguridad (`package.json`):** Fijacion de `deepmerge-ts@^8.0.2` y `effect@^3.22.5` para mantener `npm audit --omit=dev --audit-level=high` en `0` hallazgos.

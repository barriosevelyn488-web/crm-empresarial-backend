# Politica y Controles de Seguridad · CRM Empresarial ROCAV (`Backend`)

El diseno de `crm-empresarial-backend` incorpora seguridad por defecto alineada a **OWASP Top 10 (2021)**, validacion en doble frontera y proteccion de datos comerciales de una empresa en Guatemala.

---

## 1. Cobertura Explicita OWASP Top 10

| Categoria OWASP | Riesgo Mitigado | Implementacion en `crm-empresarial-backend` |
| :--- | :--- | :--- |
| **A01 · Broken Access Control** | IDOR (lectura/edicion de leads ajenos) y escalada de rol. | Middleware RBAC (`ADMIN` / `VENDEDOR`) + filtro obligatorio `vendedorId = req.user.id` en repositorios y Buscador Global + esquemas `Zod` estrictos contra *Mass Assignment*. |
| **A02 · Cryptographic Failures** | Contrasenas o llaves expuestas en BD o transito. | Hashing `bcryptjs` (`cost = 12`), refresh tokens e `integration_keys` almacenados como hash `SHA-256`, `HSTS` en produccion y cero secretos en Git (`.gitignore` previo a `git init`). |
| **A03 · Injection** | SQL Injection, XSS y CSV/Excel Formula Injection. | Consultas 100% parametrizadas en Prisma, validacion `Zod` tipada y sanitizador que neutraliza celdas que inicien con `=`, `+`, `-`, `@`, `\t` o `\r`, ademas del rechazo de archivos `.xlsm` con macros. |
| **A04 · Insecure Design** | Modo demo activo por error en produccion o leads huerfanos. | *Kill-switch* en `src/config/env.ts` que aborta el arranque productivo si `WHATSAPP_PROVIDER=sandbox` (salvo bandera explicita) o si detecta secretos `CHANGE_ME`/`dev_local_`; baja de vendedor bloqueada sin reasignacion atomica. |
| **A05 · Security Misconfiguration** | CORS abierto (`*`), cabeceras ausentes o trazas internas filtradas. | `Helmet` (`CSP`, `frame-ancestors 'none'`, `nosniff`), `CORS` contra `Set` estricto de origenes permitidos, ocultamiento de `x-powered-by` y `error-handler.middleware.ts` sin *stack traces* al cliente. |
| **A06 · Vulnerable Components** | CVEs en librerias de terceros. | Prohibicion de `xlsx` y `multer@1.x`; uso de `exceljs` + `multer@2.x`, `.npmrc` con `engine-strict=true` y auditoria `npm audit --omit=dev --audit-level=high` en `0`. |
| **A07 · Identification & Auth Failures** | Robo de JWT en `localStorage` o fuerza bruta en login. | Sesion en cookies `HttpOnly; Secure; SameSite=Strict` + doble verificacion `X-CSRF-Token`, ticket efimero de un solo uso en RAM (`ws-ticket`) para `Socket.io`, limite de tasa en login y revocacion inmediata al desactivar cuenta. |
| **A08 · Software & Data Integrity** | Webhooks falsificados o alteracion de historial comercial. | Validacion `HMAC-SHA256` (`X-Hub-Signature-256`) con `crypto.timingSafeEqual` sobre `rawBody`, claves de idempotencia y trigger PostgreSQL `APPEND-ONLY` en `lead_activities`. |
| **A09 · Security Logging & Monitoring** | Fuga de tokens o PII en logs operativos. | Correlacion por `X-Request-Id` validado por regex y redaccion automatica en `src/utils/logger.ts` (`authorization`, `cookie`, `x-integration-key`, `x-csrf-token`, `set-cookie`, `password`, `token`, `secret`). |
| **A10 · SSRF** | Peticiones salientes arbitrarias desde el servidor. | Cliente HTTP saliente acotado exclusivamente al endpoint oficial configurado de Meta Graph API en modo `cloud`. |

---

## 2. Reglas de Higiene de Secretos
1. El archivo `.env` local esta bloqueado por `.gitignore` y nunca se sube al repositorio ni a vaults de Obsidian.
2. `.env.example` documenta todas las variables requeridas usando unicamente marcadores seguros (`CHANGE_ME_*`).
3. El conector `integrations/google-sheets/Code.gs` lee `CRM_API_BASE_URL` y `CRM_INTEGRATION_KEY` desde `PropertiesService.getScriptProperties()`, sin credenciales quemadas en codigo.

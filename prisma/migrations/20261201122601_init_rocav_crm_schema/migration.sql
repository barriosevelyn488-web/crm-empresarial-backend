-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'VENDEDOR');

-- CreateEnum
CREATE TYPE "LeadOrigin" AS ENUM ('CSV', 'EXCEL', 'GOOGLE_SHEETS', 'BOT', 'MANUAL', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "LeadStage" AS ENUM ('NUEVO', 'CONTACTADO', 'NEGOCIACION', 'CERRADO_GANADO', 'CERRADO_PERDIDO');

-- CreateEnum
CREATE TYPE "LeadActivityType" AS ENUM ('LEAD_CREATED', 'BOT_INGESTED', 'SHEETS_SYNCED', 'EXCEL_IMPORTED', 'CSV_IMPORTED', 'LEAD_MERGED', 'STAGE_CHANGED', 'STAGE_REVERTED_FROM_WON', 'INLINE_FIELD_UPDATED', 'NOTE_UPDATED', 'FIRST_RESPONSE_RECORDED', 'REASSIGNED_MANUAL', 'REASSIGNED_SELLER_DEACTIVATION', 'WHATSAPP_INBOUND', 'WHATSAPP_OUTBOUND');

-- CreateEnum
CREATE TYPE "ImportSourceChannel" AS ENUM ('CSV', 'EXCEL', 'GOOGLE_SHEETS', 'BOT');

-- CreateEnum
CREATE TYPE "ImportAssignmentMode" AS ENUM ('ROUND_ROBIN', 'BULK_USER', 'FILE_COLUMN', 'UNASSIGNED_POOL');

-- CreateEnum
CREATE TYPE "ImportConflictStrategy" AS ENUM ('MERGE_EMPTY_FIELDS', 'SKIP_DUPLICATE');

-- CreateEnum
CREATE TYPE "ImportBatchStatus" AS ENUM ('PENDING_REVIEW', 'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ImportRowResolution" AS ENUM ('PENDING', 'CREATED', 'MERGED', 'DISCARDED', 'INVALID');

-- CreateEnum
CREATE TYPE "IntegrationChannel" AS ENUM ('BOT', 'GOOGLE_SHEETS');

-- CreateEnum
CREATE TYPE "WaDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "WaProvider" AS ENUM ('CLOUD', 'SANDBOX');

-- CreateEnum
CREATE TYPE "WaMessageStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED');

-- CreateEnum
CREATE TYPE "GoalPeriodType" AS ENUM ('SEMANAL', 'MENSUAL');

-- CreateEnum
CREATE TYPE "SemaforoEstado" AS ENUM ('VERDE', 'AMARILLO', 'ROJO');

-- CreateEnum
CREATE TYPE "AchievementCode" AS ENUM ('PRIMER_CIERRE', 'META_DIARIA_100', 'RACHA_5_VERDE', 'RESPUESTA_RAPIDA', 'TOP_SEMANAL');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('LEAD_ASIGNADO', 'META_ACTUALIZADA', 'LOGRO_DESBLOQUEADO', 'MENSAJE_WHATSAPP_RECIBIDO');

-- CreateTable
CREATE TABLE "system_metadata" (
    "key" VARCHAR(100) NOT NULL,
    "value" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "system_metadata_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "codigo" VARCHAR(40) NOT NULL,
    "descripcion" VARCHAR(300),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "correo" VARCHAR(160) NOT NULL,
    "telefono_e164" VARCHAR(20),
    "password_hash" VARCHAR(255) NOT NULL,
    "rol" "UserRole" NOT NULL DEFAULT 'VENDEDOR',
    "team_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "token_version" INTEGER NOT NULL DEFAULT 0,
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(6),
    "rr_orden" INTEGER NOT NULL DEFAULT 0,
    "last_assigned_at" TIMESTAMPTZ(6),
    "deactivated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "family_id" UUID NOT NULL,
    "token_hash_sha256" VARCHAR(64) NOT NULL,
    "replaced_by_hash" VARCHAR(64),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "ip_address" VARCHAR(64),
    "user_agent" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_keys" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "canal" "IntegrationChannel" NOT NULL,
    "key_prefix" VARCHAR(24) NOT NULL,
    "key_hash_sha256" VARCHAR(64) NOT NULL,
    "assignment_mode" "ImportAssignmentMode" NOT NULL DEFAULT 'ROUND_ROBIN',
    "target_vendedor_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_used_at" TIMESTAMPTZ(6),
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "integration_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "round_robin_cursors" (
    "key" VARCHAR(40) NOT NULL DEFAULT 'DEFAULT',
    "last_vendedor_id" UUID,
    "total_assignments" BIGINT NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "round_robin_cursors_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(150) NOT NULL,
    "empresa" VARCHAR(150),
    "telefono_e164" VARCHAR(20) NOT NULL,
    "correo" VARCHAR(160),
    "origen" "LeadOrigin" NOT NULL DEFAULT 'MANUAL',
    "etapa" "LeadStage" NOT NULL DEFAULT 'NUEVO',
    "monto_estimado_q" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "monto_final_q" DECIMAL(12,2),
    "motivo_perdida" VARCHAR(500),
    "nota_rapida" TEXT,
    "proximo_seguimiento" TIMESTAMPTZ(6),
    "asignado_at" TIMESTAMPTZ(6),
    "primera_respuesta_at" TIMESTAMPTZ(6),
    "cerrado_ganado_at" TIMESTAMPTZ(6),
    "cerrado_perdido_at" TIMESTAMPTZ(6),
    "wa_window_expires_at" TIMESTAMPTZ(6),
    "kanban_orden" DECIMAL(18,6) NOT NULL DEFAULT 1000.000000,
    "vendedor_id" UUID,
    "csv_batch_id" UUID,
    "external_ref" VARCHAR(120),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_activities" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "tipo" "LeadActivityType" NOT NULL,
    "from_etapa" "LeadStage",
    "to_etapa" "LeadStage",
    "descripcion" VARCHAR(500) NOT NULL,
    "payload_json" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "csv_import_batches" (
    "id" UUID NOT NULL,
    "uploaded_by_id" UUID,
    "integration_key_id" UUID,
    "source_channel" "ImportSourceChannel" NOT NULL DEFAULT 'CSV',
    "filename" VARCHAR(255) NOT NULL,
    "file_checksum_sha256" VARCHAR(64) NOT NULL,
    "idempotency_key" VARCHAR(128),
    "assignment_mode" "ImportAssignmentMode" NOT NULL,
    "bulk_target_vendedor_id" UUID,
    "fallback_to_unassigned" BOOLEAN NOT NULL DEFAULT false,
    "conflict_strategy" "ImportConflictStrategy" NOT NULL DEFAULT 'MERGE_EMPTY_FIELDS',
    "status" "ImportBatchStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "created_count" INTEGER NOT NULL DEFAULT 0,
    "merged_count" INTEGER NOT NULL DEFAULT 0,
    "discarded_count" INTEGER NOT NULL DEFAULT 0,
    "invalid_count" INTEGER NOT NULL DEFAULT 0,
    "rr_cursor_before_id" UUID,
    "rr_cursor_after_id" UUID,
    "preview_payload_json" JSONB,
    "error_summary" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),

    CONSTRAINT "csv_import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "csv_import_conflicts" (
    "id" UUID NOT NULL,
    "batch_id" UUID NOT NULL,
    "row_number" INTEGER NOT NULL,
    "raw_telefono" VARCHAR(50),
    "telefono_e164" VARCHAR(20),
    "existing_lead_id" UUID,
    "assigned_vendedor_id" UUID,
    "resolution" "ImportRowResolution" NOT NULL DEFAULT 'PENDING',
    "validation_error" VARCHAR(300),
    "raw_row_json" JSONB NOT NULL,
    "diff_applied_json" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "csv_import_conflicts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quick_replies" (
    "id" UUID NOT NULL,
    "titulo" VARCHAR(100) NOT NULL,
    "atajo" VARCHAR(40) NOT NULL,
    "cuerpo" TEXT NOT NULL,
    "variables_usadas" TEXT[],
    "categoria" VARCHAR(60),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quick_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_messages" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "vendedor_id" UUID,
    "quick_reply_id" UUID,
    "direction" "WaDirection" NOT NULL,
    "provider" "WaProvider" NOT NULL DEFAULT 'SANDBOX',
    "wa_message_id" VARCHAR(160) NOT NULL,
    "status" "WaMessageStatus" NOT NULL DEFAULT 'SENT',
    "is_within_24h_window" BOOLEAN NOT NULL DEFAULT true,
    "window_expires_at" TIMESTAMPTZ(6),
    "body" TEXT NOT NULL,
    "error_code" VARCHAR(50),
    "error_detail" VARCHAR(300),
    "sent_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "delivered_at" TIMESTAMPTZ(6),
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "whatsapp_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_goals" (
    "id" UUID NOT NULL,
    "vendedor_id" UUID NOT NULL,
    "periodo_tipo" "GoalPeriodType" NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "fecha_fin" DATE NOT NULL,
    "meta_cierres" INTEGER NOT NULL,
    "meta_monto_q" DECIMAL(12,2) NOT NULL,
    "meta_leads_contactados_diaria" INTEGER NOT NULL,
    "dias_habiles_semana" INTEGER NOT NULL DEFAULT 5,
    "assigned_by_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sales_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_goal_snapshots" (
    "id" UUID NOT NULL,
    "vendedor_id" UUID NOT NULL,
    "sales_goal_id" UUID NOT NULL,
    "fecha_gt" DATE NOT NULL,
    "es_dia_habil" BOOLEAN NOT NULL DEFAULT true,
    "meta_contactados_dia" INTEGER NOT NULL,
    "meta_cierres_dia" DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    "meta_monto_diario_q" DECIMAL(12,2) NOT NULL,
    "logro_contactados_dia" INTEGER NOT NULL DEFAULT 0,
    "logro_cierres_dia" INTEGER NOT NULL DEFAULT 0,
    "logro_monto_dia_q" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "porcentaje_cumplimiento" DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    "semaforo" "SemaforoEstado" NOT NULL DEFAULT 'ROJO',
    "racha_verde_actual" INTEGER NOT NULL DEFAULT 0,
    "racha_roja_actual" INTEGER NOT NULL DEFAULT 0,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "daily_goal_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "achievements" (
    "id" UUID NOT NULL,
    "codigo" "AchievementCode" NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "descripcion" VARCHAR(300) NOT NULL,
    "regla_json" JSONB NOT NULL DEFAULT '{}',
    "orden" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_achievements" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "achievement_id" UUID NOT NULL,
    "scope_key" VARCHAR(40) NOT NULL DEFAULT 'LIFETIME',
    "trigger_lead_id" UUID,
    "evidencia_json" JSONB NOT NULL DEFAULT '{}',
    "unlocked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "tipo" "NotificationType" NOT NULL,
    "titulo" VARCHAR(140) NOT NULL,
    "mensaje" VARCHAR(500) NOT NULL,
    "leida" BOOLEAN NOT NULL DEFAULT false,
    "leida_at" TIMESTAMPTZ(6),
    "lead_id" UUID,
    "dedupe_key" VARCHAR(160),
    "metadata_json" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_teams_codigo" ON "teams"("codigo");

-- CreateIndex
CREATE INDEX "idx_teams_active_nombre" ON "teams"("is_active", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "uq_users_correo" ON "users"("correo");

-- CreateIndex
CREATE INDEX "idx_users_active_rr_ring" ON "users"("rol", "is_active", "rr_orden", "id");

-- CreateIndex
CREATE INDEX "idx_users_team_active" ON "users"("team_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "uq_refresh_tokens_hash" ON "refresh_tokens"("token_hash_sha256");

-- CreateIndex
CREATE INDEX "idx_refresh_tokens_user_active" ON "refresh_tokens"("user_id", "revoked_at", "expires_at");

-- CreateIndex
CREATE INDEX "idx_refresh_tokens_family" ON "refresh_tokens"("family_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_integration_keys_hash" ON "integration_keys"("key_hash_sha256");

-- CreateIndex
CREATE INDEX "idx_integration_keys_canal_active" ON "integration_keys"("canal", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "uq_leads_telefono_e164" ON "leads"("telefono_e164");

-- CreateIndex
CREATE INDEX "idx_leads_vendedor_kanban" ON "leads"("vendedor_id", "etapa", "kanban_orden" ASC);

-- CreateIndex
CREATE INDEX "idx_leads_vendedor_etapa_created" ON "leads"("vendedor_id", "etapa", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_leads_vendedor_seguimiento" ON "leads"("vendedor_id", "proximo_seguimiento" ASC);

-- CreateIndex
CREATE INDEX "idx_leads_ganados_rango" ON "leads"("etapa", "cerrado_ganado_at" DESC, "vendedor_id");

-- CreateIndex
CREATE INDEX "idx_lead_activities_timeline" ON "lead_activities"("lead_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_lead_activities_actor_tipo" ON "lead_activities"("actor_user_id", "tipo", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "uq_import_batches_idempotency" ON "csv_import_batches"("idempotency_key");

-- CreateIndex
CREATE INDEX "idx_import_batches_channel_date" ON "csv_import_batches"("source_channel", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_import_batches_admin_date" ON "csv_import_batches"("uploaded_by_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_import_batches_checksum" ON "csv_import_batches"("file_checksum_sha256");

-- CreateIndex
CREATE INDEX "idx_import_conflicts_batch_res" ON "csv_import_conflicts"("batch_id", "resolution", "row_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_quick_replies_atajo" ON "quick_replies"("atajo");

-- CreateIndex
CREATE INDEX "idx_quick_replies_active" ON "quick_replies"("is_active", "categoria");

-- CreateIndex
CREATE UNIQUE INDEX "uq_wa_messages_wa_id" ON "whatsapp_messages"("wa_message_id");

-- CreateIndex
CREATE INDEX "idx_wa_messages_lead_thread" ON "whatsapp_messages"("lead_id", "sent_at" DESC);

-- CreateIndex
CREATE INDEX "idx_wa_messages_24h_window" ON "whatsapp_messages"("lead_id", "direction", "window_expires_at" DESC);

-- CreateIndex
CREATE INDEX "idx_sales_goals_lookup" ON "sales_goals"("vendedor_id", "is_active", "fecha_inicio", "fecha_fin");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sales_goals_vendedor_periodo" ON "sales_goals"("vendedor_id", "periodo_tipo", "fecha_inicio");

-- CreateIndex
CREATE INDEX "idx_snapshots_streak_eval" ON "daily_goal_snapshots"("vendedor_id", "es_dia_habil", "fecha_gt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "uq_daily_snapshot_vendedor_fecha" ON "daily_goal_snapshots"("vendedor_id", "fecha_gt");

-- CreateIndex
CREATE UNIQUE INDEX "uq_achievements_codigo" ON "achievements"("codigo");

-- CreateIndex
CREATE INDEX "idx_user_achievements_profile" ON "user_achievements"("user_id", "unlocked_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_achievement_scope" ON "user_achievements"("user_id", "achievement_id", "scope_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_notifications_dedupe_key" ON "notifications"("dedupe_key");

-- CreateIndex
CREATE INDEX "idx_notifications_inbox" ON "notifications"("user_id", "leida", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_keys" ADD CONSTRAINT "integration_keys_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_keys" ADD CONSTRAINT "integration_keys_target_vendedor_id_fkey" FOREIGN KEY ("target_vendedor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "round_robin_cursors" ADD CONSTRAINT "round_robin_cursors_last_vendedor_id_fkey" FOREIGN KEY ("last_vendedor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_vendedor_id_fkey" FOREIGN KEY ("vendedor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_csv_batch_id_fkey" FOREIGN KEY ("csv_batch_id") REFERENCES "csv_import_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_activities" ADD CONSTRAINT "lead_activities_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_activities" ADD CONSTRAINT "lead_activities_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_batches" ADD CONSTRAINT "csv_import_batches_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_batches" ADD CONSTRAINT "csv_import_batches_integration_key_id_fkey" FOREIGN KEY ("integration_key_id") REFERENCES "integration_keys"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_batches" ADD CONSTRAINT "csv_import_batches_bulk_target_vendedor_id_fkey" FOREIGN KEY ("bulk_target_vendedor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_batches" ADD CONSTRAINT "csv_import_batches_rr_cursor_before_id_fkey" FOREIGN KEY ("rr_cursor_before_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_batches" ADD CONSTRAINT "csv_import_batches_rr_cursor_after_id_fkey" FOREIGN KEY ("rr_cursor_after_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_conflicts" ADD CONSTRAINT "csv_import_conflicts_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "csv_import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_conflicts" ADD CONSTRAINT "csv_import_conflicts_existing_lead_id_fkey" FOREIGN KEY ("existing_lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "csv_import_conflicts" ADD CONSTRAINT "csv_import_conflicts_assigned_vendedor_id_fkey" FOREIGN KEY ("assigned_vendedor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quick_replies" ADD CONSTRAINT "quick_replies_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_messages" ADD CONSTRAINT "whatsapp_messages_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_messages" ADD CONSTRAINT "whatsapp_messages_vendedor_id_fkey" FOREIGN KEY ("vendedor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_messages" ADD CONSTRAINT "whatsapp_messages_quick_reply_id_fkey" FOREIGN KEY ("quick_reply_id") REFERENCES "quick_replies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_goals" ADD CONSTRAINT "sales_goals_vendedor_id_fkey" FOREIGN KEY ("vendedor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_goals" ADD CONSTRAINT "sales_goals_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_goal_snapshots" ADD CONSTRAINT "daily_goal_snapshots_vendedor_id_fkey" FOREIGN KEY ("vendedor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_goal_snapshots" ADD CONSTRAINT "daily_goal_snapshots_sales_goal_id_fkey" FOREIGN KEY ("sales_goal_id") REFERENCES "sales_goals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "achievements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_trigger_lead_id_fkey" FOREIGN KEY ("trigger_lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ==============================================================================
-- INVARIANTES FISICAS POSTGRESQL 16 · CRM EMPRESARIAL ROCAV (GTQ / +502)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Funcion inmutable para indice trigrama insensible a tildes y mayusculas
CREATE OR REPLACE FUNCTION f_unaccent_lower(input_text text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
RETURNS NULL ON NULL INPUT
AS $$
  SELECT lower(public.unaccent('public.unaccent'::regdictionary, input_text));
$$;

-- 1. Restricciones contables y de etapa sobre prospectos (leads)
ALTER TABLE "leads"
  ADD CONSTRAINT "chk_leads_telefono_e164"
    CHECK ("telefono_e164" ~ '^\+502[2-7][0-9]{7}$' OR "telefono_e164" ~ '^\+[1-9][0-9]{7,14}$'),
  ADD CONSTRAINT "chk_leads_monto_estimado_nonneg"
    CHECK ("monto_estimado_q" >= 0),
  ADD CONSTRAINT "chk_leads_cerrado_ganado_invariants"
    CHECK (
      ("etapa" = 'CERRADO_GANADO' AND "monto_final_q" IS NOT NULL AND "monto_final_q" > 0 AND "cerrado_ganado_at" IS NOT NULL)
      OR
      ("etapa" <> 'CERRADO_GANADO' AND "monto_final_q" IS NULL AND "cerrado_ganado_at" IS NULL)
    ),
  ADD CONSTRAINT "chk_leads_cerrado_perdido_invariants"
    CHECK (
      ("etapa" = 'CERRADO_PERDIDO' AND "motivo_perdida" IS NOT NULL AND length(btrim("motivo_perdida")) >= 3)
      OR
      ("etapa" <> 'CERRADO_PERDIDO')
    );

-- 2. Restricciones sobre metas comerciales (5 o 6 dias habiles) y semaforo diario
ALTER TABLE "sales_goals"
  ADD CONSTRAINT "chk_sales_goals_dias_habiles"
    CHECK ("dias_habiles_semana" IN (5, 6)),
  ADD CONSTRAINT "chk_sales_goals_fechas"
    CHECK ("fecha_fin" >= "fecha_inicio"),
  ADD CONSTRAINT "chk_sales_goals_montos"
    CHECK ("meta_monto_q" >= 0 AND "meta_cierres" >= 0 AND "meta_leads_contactados_diaria" >= 0);

ALTER TABLE "daily_goal_snapshots"
  ADD CONSTRAINT "chk_snapshots_semaforo_coherente"
    CHECK (
      ("porcentaje_cumplimiento" >= 80.00 AND "semaforo" = 'VERDE')
      OR
      ("porcentaje_cumplimiento" >= 50.00 AND "porcentaje_cumplimiento" < 80.00 AND "semaforo" = 'AMARILLO')
      OR
      ("porcentaje_cumplimiento" < 50.00 AND "semaforo" = 'ROJO')
    );

-- 3. Bitacora estrictamente inmutable APPEND-ONLY (prohibido UPDATE y DELETE)
CREATE OR REPLACE FUNCTION fn_prevent_lead_activities_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'lead_activities es APPEND-ONLY: prohibido ejecutar % sobre id=%', TG_OP, OLD.id;
END;
$$;

CREATE TRIGGER trg_lead_activities_immutable
BEFORE UPDATE OR DELETE ON "lead_activities"
FOR EACH ROW
EXECUTE FUNCTION fn_prevent_lead_activities_mutation();

-- 4. Indices parciales de alto rendimiento e indice GIN de busqueda rapida
CREATE INDEX "idx_leads_cooling_followup"
  ON "leads" ("vendedor_id", "proximo_seguimiento" ASC)
  WHERE "etapa" NOT IN ('CERRADO_GANADO', 'CERRADO_PERDIDO')
    AND "proximo_seguimiento" IS NOT NULL;

CREATE INDEX "idx_leads_won_covering"
  ON "leads" ("cerrado_ganado_at" DESC, "vendedor_id")
  INCLUDE ("monto_final_q", "origen")
  WHERE "etapa" = 'CERRADO_GANADO';

CREATE INDEX "idx_notifications_unread"
  ON "notifications" ("user_id", "created_at" DESC)
  WHERE "leida" = false;

CREATE INDEX "idx_leads_search_trgm"
  ON "leads"
  USING gin (
    (f_unaccent_lower("nombre" || ' ' || coalesce("empresa", '') || ' ' || coalesce("correo", '')) || ' ' || "telefono_e164")
    gin_trgm_ops
  );

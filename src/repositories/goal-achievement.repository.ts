import type {
  AchievementCode,
  DailyGoalSnapshot,
  Prisma,
  PrismaClient,
  SalesGoal,
  UserAchievement,
} from '@prisma/client';
import { prisma } from '../config/database.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface UnlockAchievementParams {
  readonly userId: string;
  readonly codigo: AchievementCode;
  readonly scopeKey?: string;
  readonly triggerLeadId?: string | null;
  readonly evidenciaJson?: Prisma.InputJsonValue;
}

export interface UnlockAchievementResult {
  readonly newlyUnlocked: boolean;
  readonly userAchievement: UserAchievement | null;
}

export class GoalAchievementRepository {
  public async findActiveGoalForSeller(
    vendedorId: string,
    targetDateGt: Date,
    db: DbClient = prisma,
  ): Promise<SalesGoal | null> {
    return db.salesGoal.findFirst({
      where: {
        vendedorId,
        isActive: true,
        fechaInicio: { lte: targetDateGt },
        fechaFin: { gte: targetDateGt },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  public async listRecentBusinessSnapshots(
    vendedorId: string,
    limit = 5,
    onlyClosed = false,
    db: DbClient = prisma,
  ): Promise<DailyGoalSnapshot[]> {
    return db.dailyGoalSnapshot.findMany({
      where: {
        vendedorId,
        esDiaHabil: true,
        ...(onlyClosed ? { isClosed: true } : {}),
      },
      orderBy: { fechaGt: 'desc' },
      take: limit,
    });
  }

  /**
   * Desbloquea una insignia de forma 100% idempotente y crea su notificacion unica.
   * Si ya estaba desbloqueada para el mismo (userId, achievementId, scopeKey), no duplica.
   */
  public async unlockAchievementIdempotent(
    params: UnlockAchievementParams,
  ): Promise<UnlockAchievementResult> {
    const scopeKey = params.scopeKey ?? 'LIFETIME';

    return prisma.$transaction(async (tx) => {
      const achievement = await tx.achievement.findUnique({
        where: { codigo: params.codigo },
      });

      if (!achievement || !achievement.isActive) {
        return { newlyUnlocked: false, userAchievement: null };
      }

      const existing = await tx.userAchievement.findUnique({
        where: {
          userId_achievementId_scopeKey: {
            userId: params.userId,
            achievementId: achievement.id,
            scopeKey,
          },
        },
      });

      if (existing) {
        return { newlyUnlocked: false, userAchievement: existing };
      }

      const created = await tx.userAchievement.create({
        data: {
          userId: params.userId,
          achievementId: achievement.id,
          scopeKey,
          triggerLeadId: params.triggerLeadId ?? null,
          evidenciaJson: params.evidenciaJson ?? {},
        },
      });

      const dedupeKey = `achv:${params.userId}:${achievement.codigo}:${scopeKey}`;
      await tx.notification.upsert({
        where: { dedupeKey },
        update: {},
        create: {
          userId: params.userId,
          tipo: 'LOGRO_DESBLOQUEADO',
          titulo: `Insignia desbloqueada: ${achievement.nombre}`,
          mensaje: achievement.descripcion,
          leadId: params.triggerLeadId ?? null,
          dedupeKey,
          metadataJson: {
            achievementCode: achievement.codigo,
            scopeKey,
            userAchievementId: created.id,
          },
        },
      });

      return { newlyUnlocked: true, userAchievement: created };
    });
  }
}

export const goalAchievementRepository = new GoalAchievementRepository();

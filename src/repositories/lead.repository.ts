import type {
  Lead,
  LeadActivity,
  LeadActivityType,
  LeadStage,
  Prisma,
  PrismaClient,
} from '@prisma/client';
import { prisma } from '../config/database.js';
import {
  buildLeadScopeWhere,
  type AdminLeadFilterOptions,
  type RepositoryActor,
} from './scope.helper.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface AppendLeadActivityInput {
  readonly leadId: string;
  readonly actorUserId?: string | null;
  readonly tipo: LeadActivityType;
  readonly fromEtapa?: LeadStage | null;
  readonly toEtapa?: LeadStage | null;
  readonly descripcion: string;
  readonly payloadJson?: Prisma.InputJsonValue;
}

export class LeadRepository {
  /**
   * Consulta un prospecto por ID forzando aislamiento RBAC / Anti-IDOR.
   * Si un VENDEDOR solicita el ID de otro asesor, devuelve null (tratado como 404 uniforme).
   */
  public async findByIdScoped(
    actor: RepositoryActor,
    leadId: string,
    db: DbClient = prisma,
  ): Promise<Lead | null> {
    const scopeWhere = buildLeadScopeWhere(actor);
    return db.lead.findFirst({
      where: {
        id: leadId,
        ...scopeWhere,
      },
    });
  }

  /**
   * Cruce masivo O(1) de telefonos normalizados E.164 para deduplicacion en ingesta.
   */
  public async findManyByPhones(
    phonesE164: readonly string[],
    db: DbClient = prisma,
  ): Promise<Lead[]> {
    if (phonesE164.length === 0) {
      return [];
    }

    return db.lead.findMany({
      where: {
        telefonoE164: {
          in: [...phonesE164],
        },
      },
      orderBy: {
        telefonoE164: 'asc',
      },
    });
  }

  /**
   * Buscador Global del Header con aislamiento obligatorio por rol (Anti-IDOR).
   */
  public async searchGlobalScoped(
    actor: RepositoryActor,
    rawQuery: string,
    limit = 15,
    adminFilter?: AdminLeadFilterOptions,
    db: DbClient = prisma,
  ): Promise<Lead[]> {
    const term = rawQuery.trim();
    if (term.length === 0) {
      return [];
    }

    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const scopeWhere = buildLeadScopeWhere(actor, adminFilter);

    return db.lead.findMany({
      where: {
        AND: [
          scopeWhere,
          {
            OR: [
              { nombre: { contains: term, mode: 'insensitive' } },
              { empresa: { contains: term, mode: 'insensitive' } },
              { telefonoE164: { contains: term } },
              { correo: { contains: term, mode: 'insensitive' } },
            ],
          },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: safeLimit,
    });
  }

  /**
   * Registra un evento en la bitacora inmutable (APPEND-ONLY).
   * Por diseno no existen metodos update ni delete sobre LeadActivity.
   */
  public async appendActivity(
    input: AppendLeadActivityInput,
    db: DbClient = prisma,
  ): Promise<LeadActivity> {
    return db.leadActivity.create({
      data: {
        leadId: input.leadId,
        actorUserId: input.actorUserId ?? null,
        tipo: input.tipo,
        fromEtapa: input.fromEtapa ?? null,
        toEtapa: input.toEtapa ?? null,
        descripcion: input.descripcion,
        payloadJson: input.payloadJson ?? {},
      },
    });
  }
}

export const leadRepository = new LeadRepository();

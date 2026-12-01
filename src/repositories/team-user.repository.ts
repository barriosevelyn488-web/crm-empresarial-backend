import type { Prisma, PrismaClient, RoundRobinCursor, Team, User } from '@prisma/client';
import { prisma } from '../config/database.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface ActiveSellerRingNode {
  readonly id: string;
  readonly nombre: string;
  readonly correo: string;
  readonly teamId: string | null;
  readonly rrOrden: number;
}

export class TeamUserRepository {
  /**
   * Obtiene el anillo determinista de vendedores activos para reparto Round-Robin.
   */
  public async listActiveSellersRing(
    teamId?: string,
    db: DbClient = prisma,
  ): Promise<ActiveSellerRingNode[]> {
    return db.user.findMany({
      where: {
        rol: 'VENDEDOR',
        isActive: true,
        ...(teamId ? { teamId } : {}),
      },
      select: {
        id: true,
        nombre: true,
        correo: true,
        teamId: true,
        rrOrden: true,
      },
      orderBy: [{ rrOrden: 'asc' }, { id: 'asc' }],
    });
  }

  public async findByEmail(correo: string, db: DbClient = prisma): Promise<User | null> {
    return db.user.findUnique({
      where: { correo: correo.trim().toLowerCase() },
    });
  }

  public async findById(id: string, db: DbClient = prisma): Promise<User | null> {
    return db.user.findUnique({
      where: { id },
    });
  }

  public async listTeams(onlyActive = true, db: DbClient = prisma): Promise<Team[]> {
    return db.team.findMany({
      where: onlyActive ? { isActive: true } : {},
      orderBy: { nombre: 'asc' },
    });
  }

  /**
   * Obtiene o inicializa el cursor persistente Round-Robin bajo llave dada.
   */
  public async getOrInitRoundRobinCursor(
    key = 'DEFAULT',
    db: DbClient = prisma,
  ): Promise<RoundRobinCursor> {
    return db.roundRobinCursor.upsert({
      where: { key },
      update: {},
      create: {
        key,
        lastVendedorId: null,
        totalAssignments: 0n,
      },
    });
  }
}

export const teamUserRepository = new TeamUserRepository();

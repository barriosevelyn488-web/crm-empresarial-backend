import type { Prisma, UserRole } from '@prisma/client';

export interface RepositoryActor {
  readonly id: string;
  readonly rol: UserRole;
  readonly teamId?: string | null;
}

export interface AdminLeadFilterOptions {
  readonly vendedorId?: string;
  readonly teamId?: string;
  readonly unassignedOnly?: boolean;
}

/**
 * Aislamiento obligatorio RBAC / Anti-IDOR (OWASP A01).
 * - Si el actor es VENDEDOR: fuerza siempre vendedorId = actor.id (ignora filtros ajenos).
 * - Si el actor es ADMIN: permite consultar toda la empresa o filtrar por asesor / equipo / sin asignar.
 */
export function buildLeadScopeWhere(
  actor: RepositoryActor,
  adminFilter?: AdminLeadFilterOptions,
): Prisma.LeadWhereInput {
  if (actor.rol === 'VENDEDOR') {
    return {
      vendedorId: actor.id,
    };
  }

  if (adminFilter?.unassignedOnly) {
    return {
      vendedorId: null,
    };
  }

  const where: Prisma.LeadWhereInput = {};

  if (adminFilter?.vendedorId) {
    where.vendedorId = adminFilter.vendedorId;
  }

  if (adminFilter?.teamId) {
    where.vendedor = {
      teamId: adminFilter.teamId,
    };
  }

  return where;
}

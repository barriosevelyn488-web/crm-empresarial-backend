import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Prisma } from '@prisma/client';
import { prisma } from '../../src/config/database.js';
import { goalAchievementRepository } from '../../src/repositories/goal-achievement.repository.js';
import { leadRepository } from '../../src/repositories/lead.repository.js';
import { teamUserRepository } from '../../src/repositories/team-user.repository.js';
import { neutralizeFormulaInjection } from '../../src/utils/formula-sanitizer.js';
import { normalizePhoneGt } from '../../src/utils/phone-gt.js';

describe('Paso 2 · Integridad PostgreSQL 16, Reglas GTQ/+502 y Aislamiento RBAC', () => {
  let adminId = '';
  let carlosId = '';
  let mariaId = '';
  let mariaLeadId = '';
  let testLeadId: string | null = null;
  let testActivityId: string | null = null;

  beforeAll(async () => {
    const admin = await prisma.user.findUniqueOrThrow({
      where: { correo: 'evelyn@rocav.com.gt' },
    });
    const carlos = await prisma.user.findUniqueOrThrow({
      where: { correo: 'carlos.morales@rocav.com.gt' },
    });
    const maria = await prisma.user.findUniqueOrThrow({
      where: { correo: 'maria.ixquiac@rocav.com.gt' },
    });
    const mariaLead = await prisma.lead.findUniqueOrThrow({
      where: { telefonoE164: '+50223854100' },
    });

    adminId = admin.id;
    carlosId = carlos.id;
    mariaId = maria.id;
    mariaLeadId = mariaLead.id;
  });

  afterAll(async () => {
    if (testLeadId) {
      // Limpiamos notificaciones/logros auxiliares; lead_activities es inmutable por diseno,
      // por lo que usamos un telefono dedicado de prueba aislado si persiste.
      await prisma.notification.deleteMany({ where: { leadId: testLeadId } });
    }
  });

  it('normaliza telefonos de Guatemala a +502 E.164 y rechaza formatos corruptos', () => {
    expect(normalizePhoneGt('5544-3322')).toEqual({
      valid: true,
      e164: '+50255443322',
      country: 'GT',
      error: null,
    });

    expect(normalizePhoneGt(' 502 2385 4100 ')).toEqual({
      valid: true,
      e164: '+50223854100',
      country: 'GT',
      error: null,
    });

    expect(normalizePhoneGt('0000-0000').valid).toBe(false);
    expect(normalizePhoneGt('12345').valid).toBe(false);
  });

  it('neutraliza prefijos peligrosos de CSV/Excel Formula Injection sin alterar texto legitimo', () => {
    const malicious = neutralizeFormulaInjection("=CMD|'/C calc'!A0");
    expect(malicious.wasNeutralized).toBe(true);
    expect(malicious.value.startsWith("'=")).toBe(true);

    const clean = neutralizeFormulaInjection('Distribuidora El Quetzal, S.A.');
    expect(clean).toEqual({
      value: 'Distribuidora El Quetzal, S.A.',
      wasNeutralized: false,
    });
  });

  it('hace cumplir en PostgreSQL los CHECK contables de CERRADO_GANADO, CERRADO_PERDIDO y Decimal(12,2)', async () => {
    await expect(
      prisma.lead.create({
        data: {
          nombre: 'Prueba Invalida Ganado Sin Monto',
          telefonoE164: '+50259990001',
          etapa: 'CERRADO_GANADO',
          montoEstimadoQ: new Prisma.Decimal('5000.00'),
          montoFinalQ: null,
          cerradoGanadoAt: new Date(),
          vendedorId: carlosId,
        },
      }),
    ).rejects.toThrow();

    await expect(
      prisma.lead.create({
        data: {
          nombre: 'Prueba Invalida Perdido Sin Motivo',
          telefonoE164: '+50259990002',
          etapa: 'CERRADO_PERDIDO',
          montoEstimadoQ: new Prisma.Decimal('5000.00'),
          motivoPerdida: '  ',
          vendedorId: carlosId,
        },
      }),
    ).rejects.toThrow();

    const validPhone = '+50259998877';
    const existing = await prisma.lead.findUnique({ where: { telefonoE164: validPhone } });
    const created =
      existing ??
      (await prisma.lead.create({
        data: {
          nombre: 'Cliente Verificacion Exactitud GTQ',
          empresa: 'Industrias Peten, S.A.',
          telefonoE164: validPhone,
          origen: 'MANUAL',
          etapa: 'CERRADO_GANADO',
          montoEstimadoQ: new Prisma.Decimal('15430.75'),
          montoFinalQ: new Prisma.Decimal('15430.75'),
          cerradoGanadoAt: new Date(),
          vendedorId: carlosId,
        },
      }));

    testLeadId = created.id;
    expect(created.montoFinalQ?.toFixed(2)).toBe('15430.75');
  });

  it('bloquea fisicamente UPDATE y DELETE sobre lead_activities mediante trigger APPEND-ONLY', async () => {
    if (!testLeadId) {
      throw new Error('testLeadId requerido para prueba APPEND-ONLY');
    }

    const activity = await leadRepository.appendActivity({
      leadId: testLeadId,
      actorUserId: carlosId,
      tipo: 'NOTE_UPDATED',
      descripcion: 'Registro auditable inmutable de prueba.',
      payloadJson: { nota: 'Valor original' },
    });
    testActivityId = activity.id;

    await expect(
      prisma.leadActivity.update({
        where: { id: testActivityId },
        data: { descripcion: 'Intento de alteracion prohibido' },
      }),
    ).rejects.toThrow(/APPEND-ONLY/);

    await expect(
      prisma.leadActivity.delete({
        where: { id: testActivityId },
      }),
    ).rejects.toThrow(/APPEND-ONLY/);
  });

  it('aisla estrictamente las consultas y el Buscador Global por rol (Anti-IDOR OWASP A01)', async () => {
    const crossReadByCarlos = await leadRepository.findByIdScoped(
      { id: carlosId, rol: 'VENDEDOR' },
      mariaLeadId,
    );
    expect(crossReadByCarlos).toBeNull();

    const crossSearchByCarlos = await leadRepository.searchGlobalScoped(
      { id: carlosId, rol: 'VENDEDOR' },
      'Distribuidora El Quetzal',
    );
    expect(crossSearchByCarlos).toHaveLength(0);

    const ownSearchByMaria = await leadRepository.searchGlobalScoped(
      { id: mariaId, rol: 'VENDEDOR' },
      'Quetzal',
    );
    expect(ownSearchByMaria.length).toBeGreaterThanOrEqual(1);

    const globalSearchByAdmin = await leadRepository.searchGlobalScoped(
      { id: adminId, rol: 'ADMIN' },
      'Quetzal',
    );
    expect(globalSearchByAdmin.length).toBeGreaterThanOrEqual(1);
  });

  it('excluye vendedores inactivos del anillo Round-Robin y desbloquea insignias de forma idempotente', async () => {
    const activeRing = await teamUserRepository.listActiveSellersRing();
    expect(activeRing.map((u) => u.correo)).toEqual([
      'carlos.morales@rocav.com.gt',
      'maria.ixquiac@rocav.com.gt',
      'diego.mazariegos@rocav.com.gt',
    ]);

    const scopeKey = 'TEST-IDEMPOTENCY-2026-W49';
    await prisma.userAchievement.deleteMany({
      where: { userId: carlosId, scopeKey },
    });
    await prisma.notification.deleteMany({
      where: { dedupeKey: `achv:${carlosId}:TOP_SEMANAL:${scopeKey}` },
    });

    const firstUnlock = await goalAchievementRepository.unlockAchievementIdempotent({
      userId: carlosId,
      codigo: 'TOP_SEMANAL',
      scopeKey,
      evidenciaJson: { montoSemanalQ: '32500.00' },
    });
    expect(firstUnlock.newlyUnlocked).toBe(true);

    const secondUnlock = await goalAchievementRepository.unlockAchievementIdempotent({
      userId: carlosId,
      codigo: 'TOP_SEMANAL',
      scopeKey,
      evidenciaJson: { montoSemanalQ: '32500.00' },
    });
    expect(secondUnlock.newlyUnlocked).toBe(false);
  });
});

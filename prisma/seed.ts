import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  Prisma,
  PrismaClient,
  type AchievementCode,
  type LeadOrigin,
  type LeadStage,
  type SemaforoEstado,
} from '@prisma/client';

const prisma = new PrismaClient();

function sha256Hex(raw: string): string {
  return createHash('sha256').update(raw, 'utf8').digest('hex');
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 3_600_000);
}

function addDaysUtcDate(isoDate: string, deltaDays: number): Date {
  const base = new Date(`${isoDate}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return base;
}

interface SeedLeadSpec {
  readonly telefonoE164: string;
  readonly nombre: string;
  readonly empresa: string;
  readonly correo: string;
  readonly origen: LeadOrigin;
  readonly etapa: LeadStage;
  readonly montoEstimadoQ: string;
  readonly montoFinalQ?: string;
  readonly motivoPerdida?: string;
  readonly notaRapida: string;
  readonly vendedorKey: 'carlos' | 'maria' | 'diego' | 'luis' | 'unassigned';
  readonly followUpOffsetHours?: number;
  readonly slaMinutes?: number;
  readonly waWindowOffsetHours?: number;
  readonly kanbanOrden: number;
}

async function seedSystemMetadata(): Promise<void> {
  const entries: ReadonlyArray<readonly [string, string]> = [
    ['company_name', 'ROCAV'],
    ['country_code', 'GT'],
    ['currency_code', 'GTQ'],
    ['timezone', 'America/Guatemala'],
  ];

  for (const [key, value] of entries) {
    await prisma.systemMetadata.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }
}

async function main(): Promise<void> {
  const now = new Date();
  const todayIsoGt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Guatemala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  await seedSystemMetadata();

  // 1. Equipos comerciales de ROCAV
  const teamCorp = await prisma.team.upsert({
    where: { codigo: 'CORP-Z10' },
    update: {
      nombre: 'Equipo Corporativo Zona 10',
      descripcion: 'Cuentas empresariales e industriales en Ciudad de Guatemala.',
      isActive: true,
    },
    create: {
      codigo: 'CORP-Z10',
      nombre: 'Equipo Corporativo Zona 10',
      descripcion: 'Cuentas empresariales e industriales en Ciudad de Guatemala.',
      isActive: true,
    },
  });

  const teamPyme = await prisma.team.upsert({
    where: { codigo: 'PYME-OCC' },
    update: {
      nombre: 'Equipo PyME Metropolitana y Occidente',
      descripcion: 'Atencion comercial en Mixco, Antigua Guatemala, Quetzaltenango y Verapaces.',
      isActive: true,
    },
    create: {
      codigo: 'PYME-OCC',
      nombre: 'Equipo PyME Metropolitana y Occidente',
      descripcion: 'Atencion comercial en Mixco, Antigua Guatemala, Quetzaltenango y Verapaces.',
      isActive: true,
    },
  });

  // 2. Usuarios (1 Admin + 3 Vendedores Activos + 1 Vendedor Inactivo historico)
  const adminPasswordHash = await bcrypt.hash('RocavAdmin2026!', 12);
  const sellerPasswordHash = await bcrypt.hash('RocavVentas2026!', 12);

  const adminEvelyn = await prisma.user.upsert({
    where: { correo: 'evelyn@rocav.com.gt' },
    update: {
      nombre: 'Evelyn Barrios',
      telefonoE164: '+50255100001',
      rol: 'ADMIN',
      isActive: true,
    },
    create: {
      nombre: 'Evelyn Barrios',
      correo: 'evelyn@rocav.com.gt',
      telefonoE164: '+50255100001',
      passwordHash: adminPasswordHash,
      rol: 'ADMIN',
      isActive: true,
      rrOrden: 0,
    },
  });

  const sellerCarlos = await prisma.user.upsert({
    where: { correo: 'carlos.morales@rocav.com.gt' },
    update: {
      nombre: 'Carlos Morales',
      telefonoE164: '+50241203344',
      teamId: teamCorp.id,
      rol: 'VENDEDOR',
      isActive: true,
      rrOrden: 1,
    },
    create: {
      nombre: 'Carlos Morales',
      correo: 'carlos.morales@rocav.com.gt',
      telefonoE164: '+50241203344',
      passwordHash: sellerPasswordHash,
      teamId: teamCorp.id,
      rol: 'VENDEDOR',
      isActive: true,
      rrOrden: 1,
    },
  });

  const sellerMaria = await prisma.user.upsert({
    where: { correo: 'maria.ixquiac@rocav.com.gt' },
    update: {
      nombre: 'Maria Jose Ixquiac',
      telefonoE164: '+50232908811',
      teamId: teamPyme.id,
      rol: 'VENDEDOR',
      isActive: true,
      rrOrden: 2,
    },
    create: {
      nombre: 'Maria Jose Ixquiac',
      correo: 'maria.ixquiac@rocav.com.gt',
      telefonoE164: '+50232908811',
      passwordHash: sellerPasswordHash,
      teamId: teamPyme.id,
      rol: 'VENDEDOR',
      isActive: true,
      rrOrden: 2,
    },
  });

  const sellerDiego = await prisma.user.upsert({
    where: { correo: 'diego.mazariegos@rocav.com.gt' },
    update: {
      nombre: 'Diego Mazariegos',
      telefonoE164: '+50258114422',
      teamId: teamCorp.id,
      rol: 'VENDEDOR',
      isActive: true,
      rrOrden: 3,
    },
    create: {
      nombre: 'Diego Mazariegos',
      correo: 'diego.mazariegos@rocav.com.gt',
      telefonoE164: '+50258114422',
      passwordHash: sellerPasswordHash,
      teamId: teamCorp.id,
      rol: 'VENDEDOR',
      isActive: true,
      rrOrden: 3,
    },
  });

  const sellerLuisInactivo = await prisma.user.upsert({
    where: { correo: 'luis.estrada@rocav.com.gt' },
    update: {
      nombre: 'Luis Estrada',
      telefonoE164: '+50244887766',
      teamId: teamPyme.id,
      rol: 'VENDEDOR',
      isActive: false,
      rrOrden: 4,
      deactivatedAt: addHours(now, -240),
    },
    create: {
      nombre: 'Luis Estrada',
      correo: 'luis.estrada@rocav.com.gt',
      telefonoE164: '+50244887766',
      passwordHash: sellerPasswordHash,
      teamId: teamPyme.id,
      rol: 'VENDEDOR',
      isActive: false,
      rrOrden: 4,
      deactivatedAt: addHours(now, -240),
    },
  });

  // 3. Puntero Round-Robin persistente (siguiente turno caera en Carlos Morales)
  await prisma.roundRobinCursor.upsert({
    where: { key: 'DEFAULT' },
    update: { lastVendedorId: sellerDiego.id },
    create: {
      key: 'DEFAULT',
      lastVendedorId: sellerDiego.id,
      totalAssignments: 21n,
    },
  });

  // 4. Llaves de integracion sintetica (almacenadas solo como SHA-256)
  const devBotKeyHash = sha256Hex('rocav_bot_dev_key_sintetica_gt_2026');
  await prisma.integrationKey.upsert({
    where: { keyHashSha256: devBotKeyHash },
    update: { isActive: true },
    create: {
      nombre: 'Conector Bot Captura Web ROCAV (Demo)',
      canal: 'BOT',
      keyPrefix: 'rocav_bot_dev_',
      keyHashSha256: devBotKeyHash,
      assignmentMode: 'ROUND_ROBIN',
      createdById: adminEvelyn.id,
    },
  });

  const devSheetsKeyHash = sha256Hex('rocav_sheets_dev_key_sintetica_gt_2026');
  await prisma.integrationKey.upsert({
    where: { keyHashSha256: devSheetsKeyHash },
    update: { isActive: true },
    create: {
      nombre: 'Sincronizador Google Sheets Mercadeo (Demo)',
      canal: 'GOOGLE_SHEETS',
      keyPrefix: 'rocav_sheets_',
      keyHashSha256: devSheetsKeyHash,
      assignmentMode: 'ROUND_ROBIN',
      createdById: adminEvelyn.id,
    },
  });

  // 5. Catalogo oficial de las 5 Insignias SVG deterministas (cero emojis)
  const achievementsCatalog: ReadonlyArray<{
    readonly codigo: AchievementCode;
    readonly nombre: string;
    readonly descripcion: string;
    readonly orden: number;
    readonly reglaJson: Prisma.InputJsonValue;
  }> = [
    {
      codigo: 'PRIMER_CIERRE',
      nombre: 'Primer Cierre',
      descripcion: 'Registrar su primer prospecto conciliado en etapa Cerrado Ganado.',
      orden: 1,
      reglaJson: { minClosedWonCount: 1 },
    },
    {
      codigo: 'META_DIARIA_100',
      nombre: 'Meta Diaria al 100%',
      descripcion: 'Alcanzar o superar el 100% de su meta comercial diaria en Quetzales o cierres.',
      orden: 2,
      reglaJson: { minDailyCompliancePct: 100 },
    },
    {
      codigo: 'RACHA_5_VERDE',
      nombre: 'Racha de 5 Dias en Verde',
      descripcion: 'Acumular 5 jornadas habiles consecutivas con semaforo en estado Verde (>= 80%).',
      orden: 3,
      reglaJson: { consecutiveGreenBusinessDays: 5, minPct: 80 },
    },
    {
      codigo: 'RESPUESTA_RAPIDA',
      nombre: 'Respuesta Rapida',
      descripcion: 'Atender un prospecto entrante dentro de los primeros 15 minutos desde su asignacion.',
      orden: 4,
      reglaJson: { maxFirstResponseMinutes: 15 },
    },
    {
      codigo: 'TOP_SEMANAL',
      nombre: 'Top Vendedor Semanal',
      descripcion: 'Liderar el ranking semanal verificado de ingresos cerrados en Quetzales.',
      orden: 5,
      reglaJson: { weeklyRankPosition: 1 },
    },
  ];

  for (const item of achievementsCatalog) {
    await prisma.achievement.upsert({
      where: { codigo: item.codigo },
      update: {
        nombre: item.nombre,
        descripcion: item.descripcion,
        orden: item.orden,
        reglaJson: item.reglaJson,
        isActive: true,
      },
      create: {
        codigo: item.codigo,
        nombre: item.nombre,
        descripcion: item.descripcion,
        orden: item.orden,
        reglaJson: item.reglaJson,
        isActive: true,
      },
    });
  }

  // 6. Respuestas rapidas de WhatsApp con variables dinamicas (cero emojis)
  const quickRepliesCatalog = [
    {
      atajo: '/bienvenida',
      titulo: 'Saludo inicial ROCAV',
      categoria: 'Apertura',
      variablesUsadas: ['nombre_lead', 'vendedor', 'empresa'],
      cuerpo:
        'Buen dia {{nombre_lead}}, le saluda {{vendedor}} del equipo comercial de {{empresa}}. Recibimos su solicitud y quedo atento para apoyarle con su cotizacion en Quetzales.',
    },
    {
      atajo: '/propuesta',
      titulo: 'Envio de propuesta en Quetzales',
      categoria: 'Negociacion',
      variablesUsadas: ['nombre_lead', 'empresa'],
      cuerpo:
        'Estimado(a) {{nombre_lead}}, le comparto la propuesta economica de {{empresa}} expresada en Quetzales (GTQ). Quedo disponible para resolver cualquier consulta.',
    },
    {
      atajo: '/seguimiento',
      titulo: 'Seguimiento cordial de cotizacion',
      categoria: 'Seguimiento',
      variablesUsadas: ['nombre_lead', 'vendedor', 'empresa'],
      cuerpo:
        'Hola {{nombre_lead}}, le escribe {{vendedor}} de {{empresa}}. Deseaba confirmar si pudo revisar la propuesta enviada y si requiere algun ajuste en alcance o tiempos.',
    },
    {
      atajo: '/confirmacion',
      titulo: 'Confirmacion de pedido aprobado',
      categoria: 'Cierre',
      variablesUsadas: ['nombre_lead', 'empresa'],
      cuerpo:
        'Muchas gracias por su confianza, {{nombre_lead}}. Hemos registrado la aprobacion formal con {{empresa}} para iniciar la coordinacion operativa.',
    },
  ] as const;

  const quickReplyByShortcut = new Map<string, string>();
  for (const qr of quickRepliesCatalog) {
    const saved = await prisma.quickReply.upsert({
      where: { atajo: qr.atajo },
      update: {
        titulo: qr.titulo,
        categoria: qr.categoria,
        cuerpo: qr.cuerpo,
        variablesUsadas: [...qr.variablesUsadas],
        isActive: true,
      },
      create: {
        atajo: qr.atajo,
        titulo: qr.titulo,
        categoria: qr.categoria,
        cuerpo: qr.cuerpo,
        variablesUsadas: [...qr.variablesUsadas],
        createdById: adminEvelyn.id,
        isActive: true,
      },
    });
    quickReplyByShortcut.set(qr.atajo, saved.id);
  }

  // 7. Prospectos empresariales realistas de Guatemala (+502 y montos exactos en Q)
  const sellerMap = {
    carlos: sellerCarlos.id,
    maria: sellerMaria.id,
    diego: sellerDiego.id,
    luis: sellerLuisInactivo.id,
    unassigned: null,
  } as const;

  const leadsCatalog: readonly SeedLeadSpec[] = [
    {
      telefonoE164: '+50223854100',
      nombre: 'Roberto Castaneda',
      empresa: 'Distribuidora El Quetzal, S.A.',
      correo: 'rcastaneda@elquetzal.com.gt',
      origen: 'CSV',
      etapa: 'CERRADO_GANADO',
      montoEstimadoQ: '28500.00',
      montoFinalQ: '29800.00',
      notaRapida: 'Contrato anual aprobado para sucursales de Zona 10 y Carretera a El Salvador.',
      vendedorKey: 'maria',
      slaMinutes: 6,
      waWindowOffsetHours: 14,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50254112233',
      nombre: 'Andrea Villatoro',
      empresa: 'Textiles Los Altos Quetzaltenango',
      correo: 'avillatoro@textileslosaltos.gt',
      origen: 'EXCEL',
      etapa: 'CERRADO_GANADO',
      montoEstimadoQ: '18000.00',
      montoFinalQ: '18500.00',
      notaRapida: 'Planta en Xela confirmo orden inicial.',
      vendedorKey: 'maria',
      slaMinutes: 9,
      waWindowOffsetHours: 8,
      kanbanOrden: 2000,
    },
    {
      telefonoE164: '+50242198877',
      nombre: 'Jorge Mario Samayoa',
      empresa: 'Ferreteria Las Americas Mixco',
      correo: 'jsamayoa@ferreamericas.com.gt',
      origen: 'GOOGLE_SHEETS',
      etapa: 'NEGOCIACION',
      montoEstimadoQ: '14200.00',
      notaRapida: 'Solicito ajuste por volumen para tres bodegas en Calzada Roosevelt.',
      vendedorKey: 'maria',
      followUpOffsetHours: 4,
      slaMinutes: 11,
      waWindowOffsetHours: 18,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50231445566',
      nombre: 'Claudia Monterroso',
      empresa: 'Hotel y Cafe Santa Catalina',
      correo: 'gerencia@santacatalina.gt',
      origen: 'BOT',
      etapa: 'CONTACTADO',
      montoEstimadoQ: '9600.00',
      notaRapida: 'Interesada en paquete trimestral para sede en Antigua Guatemala.',
      vendedorKey: 'maria',
      followUpOffsetHours: -6,
      slaMinutes: 8,
      waWindowOffsetHours: -30,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50257889900',
      nombre: 'Estuardo Chocooj',
      empresa: 'Agroexportadora Las Verapaces',
      correo: 'echocooj@agroverapaces.gt',
      origen: 'WHATSAPP',
      etapa: 'NUEVO',
      montoEstimadoQ: '22000.00',
      notaRapida: 'Ingreso por canal directo solicitando cotizacion para Coban.',
      vendedorKey: 'maria',
      followUpOffsetHours: 2,
      waWindowOffsetHours: 20,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50224701122',
      nombre: ' Gabriela Asturias',
      empresa: 'Corporacion Industrial Reforma',
      correo: 'gasturias@cireforma.com.gt',
      origen: 'CSV',
      etapa: 'CERRADO_GANADO',
      montoEstimadoQ: '34000.00',
      montoFinalQ: '32500.00',
      notaRapida: 'Orden cerrada con entrega programada en Zona 9.',
      vendedorKey: 'carlos',
      slaMinutes: 12,
      waWindowOffsetHours: 10,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50245667788',
      nombre: 'Hector Leonel Pineda',
      empresa: 'Logistica del Pacifico Escuintla',
      correo: 'hpineda@logisticapacifico.gt',
      origen: 'EXCEL',
      etapa: 'NEGOCIACION',
      montoEstimadoQ: '41000.00',
      notaRapida: 'En revision por junta directiva; seguimiento prioritario vencido.',
      vendedorKey: 'carlos',
      followUpOffsetHours: -18,
      slaMinutes: 20,
      waWindowOffsetHours: -36,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50233221144',
      nombre: 'Paola Marroquin',
      empresa: 'Clinicas Medicas Vista Hermosa',
      correo: 'pmarroquin@cmvistahermosa.gt',
      origen: 'BOT',
      etapa: 'CONTACTADO',
      montoEstimadoQ: '15800.00',
      notaRapida: 'Reunion virtual agendada para presentar alcance tecnico.',
      vendedorKey: 'carlos',
      followUpOffsetHours: 5,
      slaMinutes: 14,
      waWindowOffsetHours: 16,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50251234567',
      nombre: 'Byron Orellana',
      empresa: 'Constructora Cumbre Dorada',
      correo: 'borellana@cumbredorada.com.gt',
      origen: 'GOOGLE_SHEETS',
      etapa: 'NUEVO',
      montoEstimadoQ: '27400.00',
      notaRapida: 'Prospecto captado en formulario corporativo.',
      vendedorKey: 'carlos',
      followUpOffsetHours: 3,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50248990011',
      nombre: 'Silvia Recinos',
      empresa: 'Alimentos San Cristobal',
      correo: 'srecinos@alimentossancristobal.gt',
      origen: 'CSV',
      etapa: 'CERRADO_PERDIDO',
      montoEstimadoQ: '12500.00',
      motivoPerdida: 'Sin presupuesto aprobado para este trimestre fiscal.',
      notaRapida: 'Retomar contacto en apertura del proximo trimestre.',
      vendedorKey: 'carlos',
      slaMinutes: 18,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50259012345',
      nombre: 'Marco Tulio Cifuentes',
      empresa: 'Importadora Automotriz Proceres',
      correo: 'mcifuentes@iaproceres.com.gt',
      origen: 'CSV',
      etapa: 'NEGOCIACION',
      montoEstimadoQ: '19500.00',
      notaRapida: 'Pendiente enviar comparativo comercial actualizado.',
      vendedorKey: 'diego',
      followUpOffsetHours: -28,
      slaMinutes: 45,
      waWindowOffsetHours: -48,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50236778899',
      nombre: 'Karina De Leon',
      empresa: 'Panaderias Artesanales Xelapan Centro',
      correo: 'kdeleon@panaderiaxela.gt',
      origen: 'BOT',
      etapa: 'NUEVO',
      montoEstimadoQ: '8900.00',
      notaRapida: 'Sin primer contacto registrado aun (alerta de enfriamiento).',
      vendedorKey: 'diego',
      followUpOffsetHours: -12,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50241908765',
      nombre: 'Otto Rene Barrios',
      empresa: 'Servicios Agricolas Chimaltenango',
      correo: 'obarrios@agrochimal.gt',
      origen: 'EXCEL',
      etapa: 'CERRADO_PERDIDO',
      montoEstimadoQ: '16300.00',
      motivoPerdida: 'Competencia ofrecio credito comercial a 60 dias.',
      notaRapida: 'Cliente valoro atencion pero priorizo plazo de financiamiento.',
      vendedorKey: 'diego',
      slaMinutes: 35,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50222334455',
      nombre: 'Patricia Solares',
      empresa: 'Farmacias Comunidad Saludable',
      correo: 'psolares@comunidadsaludable.gt',
      origen: 'CSV',
      etapa: 'CERRADO_GANADO',
      montoEstimadoQ: '21000.00',
      montoFinalQ: '21000.00',
      notaRapida: 'Venta historica cerrada por asesor previo antes de su baja.',
      vendedorKey: 'luis',
      slaMinutes: 15,
      kanbanOrden: 1000,
    },
    {
      telefonoE164: '+50238901122',
      nombre: 'Fernando Quezada',
      empresa: 'Centro Educativo Bilingue Petapa',
      correo: 'fquezada@cebpetapa.edu.gt',
      origen: 'GOOGLE_SHEETS',
      etapa: 'NUEVO',
      montoEstimadoQ: '11400.00',
      notaRapida: 'En bolsa sin asignar para pruebas de reparto administrativo.',
      vendedorKey: 'unassigned',
      kanbanOrden: 1000,
    },
  ];

  let firstMariaWonLeadId: string | null = null;

  for (const spec of leadsCatalog) {
    const vendedorId = sellerMap[spec.vendedorKey];
    const asignadoAt = vendedorId ? addHours(now, -72) : null;
    const primeraRespuestaAt =
      asignadoAt && spec.slaMinutes !== undefined
        ? new Date(asignadoAt.getTime() + spec.slaMinutes * 60_000)
        : null;
    const cerradoGanadoAt = spec.etapa === 'CERRADO_GANADO' ? addHours(now, -12) : null;
    const cerradoPerdidoAt = spec.etapa === 'CERRADO_PERDIDO' ? addHours(now, -20) : null;
    const proximoSeguimiento =
      spec.followUpOffsetHours !== undefined ? addHours(now, spec.followUpOffsetHours) : null;
    const waWindowExpiresAt =
      spec.waWindowOffsetHours !== undefined ? addHours(now, spec.waWindowOffsetHours) : null;

    const existing = await prisma.lead.findUnique({
      where: { telefonoE164: spec.telefonoE164 },
    });

    const lead = existing
      ? await prisma.lead.update({
          where: { id: existing.id },
          data: {
            nombre: spec.nombre.trim(),
            empresa: spec.empresa,
            correo: spec.correo,
            notaRapida: spec.notaRapida,
          },
        })
      : await prisma.lead.create({
          data: {
            telefonoE164: spec.telefonoE164,
            nombre: spec.nombre.trim(),
            empresa: spec.empresa,
            correo: spec.correo,
            origen: spec.origen,
            etapa: spec.etapa,
            montoEstimadoQ: new Prisma.Decimal(spec.montoEstimadoQ),
            montoFinalQ: spec.montoFinalQ ? new Prisma.Decimal(spec.montoFinalQ) : null,
            motivoPerdida: spec.motivoPerdida ?? null,
            notaRapida: spec.notaRapida,
            vendedorId,
            asignadoAt,
            primeraRespuestaAt,
            cerradoGanadoAt,
            cerradoPerdidoAt,
            proximoSeguimiento,
            waWindowExpiresAt,
            kanbanOrden: new Prisma.Decimal(spec.kanbanOrden),
          },
        });

    if (!existing) {
      await prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          actorUserId: vendedorId ?? adminEvelyn.id,
          tipo: 'LEAD_CREATED',
          toEtapa: spec.etapa,
          descripcion: `Prospecto registrado desde canal ${spec.origen} en Guatemala.`,
          payloadJson: {
            origen: spec.origen,
            montoEstimadoQ: spec.montoEstimadoQ,
          },
        },
      });
    }

    if (spec.vendedorKey === 'maria' && spec.etapa === 'CERRADO_GANADO' && !firstMariaWonLeadId) {
      firstMariaWonLeadId = lead.id;

      const welcomeQrId = quickReplyByShortcut.get('/bienvenida') ?? null;
      await prisma.whatsappMessage.upsert({
        where: { waMessageId: 'wamid.sandbox.seed.maria.inbound.001' },
        update: {},
        create: {
          leadId: lead.id,
          vendedorId: sellerMaria.id,
          direction: 'INBOUND',
          provider: 'SANDBOX',
          waMessageId: 'wamid.sandbox.seed.maria.inbound.001',
          status: 'READ',
          isWithin24hWindow: true,
          windowExpiresAt: addHours(now, 14),
          body: 'Buen dia, solicitamos confirmar disponibilidad para entrega en Zona 10.',
          sentAt: addHours(now, -10),
          deliveredAt: addHours(now, -10),
          readAt: addHours(now, -9),
        },
      });

      await prisma.whatsappMessage.upsert({
        where: { waMessageId: 'wamid.sandbox.seed.maria.outbound.002' },
        update: {},
        create: {
          leadId: lead.id,
          vendedorId: sellerMaria.id,
          quickReplyId: welcomeQrId,
          direction: 'OUTBOUND',
          provider: 'SANDBOX',
          waMessageId: 'wamid.sandbox.seed.maria.outbound.002',
          status: 'DELIVERED',
          isWithin24hWindow: true,
          windowExpiresAt: addHours(now, 14),
          body: 'Buen dia Roberto Castaneda, le saluda Maria Jose Ixquiac del equipo comercial de ROCAV. Confirmamos disponibilidad inmediata para su pedido en Zona 10.',
          sentAt: addHours(now, -9),
          deliveredAt: addHours(now, -9),
        },
      });
    }
  }

  // 8. Metas semanales activas (5 y 6 dias habiles) y Snapshots Diarios del Semaforo
  const weekStart = addDaysUtcDate(todayIsoGt, -4);
  const weekEnd = addDaysUtcDate(todayIsoGt, 2);

  const goalCarlos = await prisma.salesGoal.upsert({
    where: {
      vendedorId_periodoTipo_fechaInicio: {
        vendedorId: sellerCarlos.id,
        periodoTipo: 'SEMANAL',
        fechaInicio: weekStart,
      },
    },
    update: { metaMontoQ: new Prisma.Decimal('40000.00'), metaCierres: 4, diasHabilesSemana: 5 },
    create: {
      vendedorId: sellerCarlos.id,
      periodoTipo: 'SEMANAL',
      fechaInicio: weekStart,
      fechaFin: weekEnd,
      metaCierres: 4,
      metaMontoQ: new Prisma.Decimal('40000.00'),
      metaLeadsContactadosDiaria: 8,
      diasHabilesSemana: 5,
      assignedById: adminEvelyn.id,
      isActive: true,
    },
  });

  const goalMaria = await prisma.salesGoal.upsert({
    where: {
      vendedorId_periodoTipo_fechaInicio: {
        vendedorId: sellerMaria.id,
        periodoTipo: 'SEMANAL',
        fechaInicio: weekStart,
      },
    },
    update: { metaMontoQ: new Prisma.Decimal('48000.00'), metaCierres: 6, diasHabilesSemana: 6 },
    create: {
      vendedorId: sellerMaria.id,
      periodoTipo: 'SEMANAL',
      fechaInicio: weekStart,
      fechaFin: weekEnd,
      metaCierres: 6,
      metaMontoQ: new Prisma.Decimal('48000.00'),
      metaLeadsContactadosDiaria: 10,
      diasHabilesSemana: 6,
      assignedById: adminEvelyn.id,
      isActive: true,
    },
  });

  const goalDiego = await prisma.salesGoal.upsert({
    where: {
      vendedorId_periodoTipo_fechaInicio: {
        vendedorId: sellerDiego.id,
        periodoTipo: 'SEMANAL',
        fechaInicio: weekStart,
      },
    },
    update: { metaMontoQ: new Prisma.Decimal('35000.00'), metaCierres: 4, diasHabilesSemana: 5 },
    create: {
      vendedorId: sellerDiego.id,
      periodoTipo: 'SEMANAL',
      fechaInicio: weekStart,
      fechaFin: weekEnd,
      metaCierres: 4,
      metaMontoQ: new Prisma.Decimal('35000.00'),
      metaLeadsContactadosDiaria: 8,
      diasHabilesSemana: 5,
      assignedById: adminEvelyn.id,
      isActive: true,
    },
  });

  // Maria: 4 dias habiles previos cerrados en VERDE (>= 80%) + hoy en AMARILLO (lista para cruzar a 5to VERDE)
  const mariaHistory: ReadonlyArray<{
    readonly delta: number;
    readonly pct: string;
    readonly semaforo: SemaforoEstado;
    readonly rachaVerde: number;
    readonly closed: boolean;
  }> = [
    { delta: -4, pct: '88.00', semaforo: 'VERDE', rachaVerde: 1, closed: true },
    { delta: -3, pct: '92.50', semaforo: 'VERDE', rachaVerde: 2, closed: true },
    { delta: -2, pct: '85.00', semaforo: 'VERDE', rachaVerde: 3, closed: true },
    { delta: -1, pct: '105.00', semaforo: 'VERDE', rachaVerde: 4, closed: true },
    { delta: 0, pct: '75.00', semaforo: 'AMARILLO', rachaVerde: 4, closed: false },
  ];

  for (const snap of mariaHistory) {
    const fechaGt = addDaysUtcDate(todayIsoGt, snap.delta);
    await prisma.dailyGoalSnapshot.upsert({
      where: {
        vendedorId_fechaGt: { vendedorId: sellerMaria.id, fechaGt },
      },
      update: {
        porcentajeCumplimiento: new Prisma.Decimal(snap.pct),
        semaforo: snap.semaforo,
        rachaVerdeActual: snap.rachaVerde,
        isClosed: snap.closed,
      },
      create: {
        vendedorId: sellerMaria.id,
        salesGoalId: goalMaria.id,
        fechaGt,
        esDiaHabil: true,
        metaContactadosDia: 10,
        metaCierresDia: new Prisma.Decimal('1.00'),
        metaMontoDiarioQ: new Prisma.Decimal('8000.00'),
        logroContactadosDia: 9,
        logroCierresDia: 1,
        logroMontoDiaQ: new Prisma.Decimal('8200.00'),
        porcentajeCumplimiento: new Prisma.Decimal(snap.pct),
        semaforo: snap.semaforo,
        rachaVerdeActual: snap.rachaVerde,
        rachaRojaActual: 0,
        isClosed: snap.closed,
      },
    });
  }

  // Diego: 3 dias habiles cerrados consecutivos en ROJO (< 50%) -> activa alerta automatica en 3.3
  const diegoRedStreak = [
    { delta: -3, pct: '35.00', rachaRoja: 1 },
    { delta: -2, pct: '40.00', rachaRoja: 2 },
    { delta: -1, pct: '25.00', rachaRoja: 3 },
  ] as const;

  for (const snap of diegoRedStreak) {
    const fechaGt = addDaysUtcDate(todayIsoGt, snap.delta);
    await prisma.dailyGoalSnapshot.upsert({
      where: {
        vendedorId_fechaGt: { vendedorId: sellerDiego.id, fechaGt },
      },
      update: {
        porcentajeCumplimiento: new Prisma.Decimal(snap.pct),
        semaforo: 'ROJO',
        rachaRojaActual: snap.rachaRoja,
        isClosed: true,
      },
      create: {
        vendedorId: sellerDiego.id,
        salesGoalId: goalDiego.id,
        fechaGt,
        esDiaHabil: true,
        metaContactadosDia: 8,
        metaCierresDia: new Prisma.Decimal('0.80'),
        metaMontoDiarioQ: new Prisma.Decimal('7000.00'),
        logroContactadosDia: 2,
        logroCierresDia: 0,
        logroMontoDiaQ: new Prisma.Decimal('0.00'),
        porcentajeCumplimiento: new Prisma.Decimal(snap.pct),
        semaforo: 'ROJO',
        rachaVerdeActual: 0,
        rachaRojaActual: snap.rachaRoja,
        isClosed: true,
      },
    });
  }

  // Carlos: dia actual en AMARILLO (65%)
  const todayDateUtc = addDaysUtcDate(todayIsoGt, 0);
  await prisma.dailyGoalSnapshot.upsert({
    where: {
      vendedorId_fechaGt: { vendedorId: sellerCarlos.id, fechaGt: todayDateUtc },
    },
    update: {
      porcentajeCumplimiento: new Prisma.Decimal('65.00'),
      semaforo: 'AMARILLO',
    },
    create: {
      vendedorId: sellerCarlos.id,
      salesGoalId: goalCarlos.id,
      fechaGt: todayDateUtc,
      esDiaHabil: true,
      metaContactadosDia: 8,
      metaCierresDia: new Prisma.Decimal('0.80'),
      metaMontoDiarioQ: new Prisma.Decimal('8000.00'),
      logroContactadosDia: 5,
      logroCierresDia: 1,
      logroMontoDiaQ: new Prisma.Decimal('5200.00'),
      porcentajeCumplimiento: new Prisma.Decimal('65.00'),
      semaforo: 'AMARILLO',
      rachaVerdeActual: 1,
      rachaRojaActual: 0,
      isClosed: false,
    },
  });

  // 9. Logros iniciales verificados y notificaciones de los 4 eventos para demo inmediata
  const primerCierreAchv = await prisma.achievement.findUniqueOrThrow({
    where: { codigo: 'PRIMER_CIERRE' },
  });
  const respuestaRapidaAchv = await prisma.achievement.findUniqueOrThrow({
    where: { codigo: 'RESPUESTA_RAPIDA' },
  });

  await prisma.userAchievement.upsert({
    where: {
      userId_achievementId_scopeKey: {
        userId: sellerMaria.id,
        achievementId: primerCierreAchv.id,
        scopeKey: 'LIFETIME',
      },
    },
    update: {},
    create: {
      userId: sellerMaria.id,
      achievementId: primerCierreAchv.id,
      scopeKey: 'LIFETIME',
      triggerLeadId: firstMariaWonLeadId,
      evidenciaJson: { montoFinalQ: '29800.00' },
    },
  });

  await prisma.userAchievement.upsert({
    where: {
      userId_achievementId_scopeKey: {
        userId: sellerMaria.id,
        achievementId: respuestaRapidaAchv.id,
        scopeKey: 'LIFETIME',
      },
    },
    update: {},
    create: {
      userId: sellerMaria.id,
      achievementId: respuestaRapidaAchv.id,
      scopeKey: 'LIFETIME',
      triggerLeadId: firstMariaWonLeadId,
      evidenciaJson: { slaMinutes: 6 },
    },
  });

  await prisma.notification.upsert({
    where: { dedupeKey: 'seed:notif:maria:lead_asignado' },
    update: {},
    create: {
      userId: sellerMaria.id,
      tipo: 'LEAD_ASIGNADO',
      titulo: 'Nuevo prospecto asignado',
      mensaje: 'Se le asigno Agroexportadora Las Verapaces (+50257889900).',
      leadId: firstMariaWonLeadId,
      dedupeKey: 'seed:notif:maria:lead_asignado',
    },
  });

  await prisma.notification.upsert({
    where: { dedupeKey: 'seed:notif:maria:wa_inbound' },
    update: {},
    create: {
      userId: sellerMaria.id,
      tipo: 'MENSAJE_WHATSAPP_RECIBIDO',
      titulo: 'Mensaje entrante de WhatsApp',
      mensaje: 'Roberto Castaneda (Distribuidora El Quetzal, S.A.) envio un mensaje.',
      leadId: firstMariaWonLeadId,
      dedupeKey: 'seed:notif:maria:wa_inbound',
    },
  });

  process.stdout.write(
    `[SEED OK] Base de datos ROCAV Guatemala inicializada (equipos=2, usuarios=5, prospectos=${String(leadsCatalog.length)}, insignias=5, respuestas_rapidas=4).\n`,
  );
}

main()
  .catch((error: unknown) => {
    const detail = error instanceof Error ? error.message : String(error);
    process.stderr.write(`[SEED ERROR] Fallo al poblar base de datos ROCAV: ${detail}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

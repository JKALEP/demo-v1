import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Parámetros del sistema (fila única, igual que la hoja PARAMETROS)
  await prisma.parametrosSistema.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      precioDiaSupervisor: 150.0,
      diasElaboracionInforme: 3,
      diasEsperaConformidad: 10,
      diasContabilidadFacturar: 2,
    },
  });

  // 2. Los 14 supervisores (tal cual la hoja PARAMETROS, filas A11:A24)
  const nombresSupervisores = [
    'Arturo Dilas', 'Cristhian Chavez', 'Digno Saldaña', 'Edward Arenas',
    'Edy Ipanaque', 'George Paez', 'Giamcarlos Reat', 'Hairo Luciano',
    'Jaime Ureta', 'Jeiner Cadenas', 'Luis Rivera', 'Luis Santisteban',
    'Sergio Huaman', 'Waldir Reyes',
  ];

  for (const nombre of nombresSupervisores) {
    await prisma.supervisor.upsert({
      where: { nombreCompleto: nombre },
      update: {},
      create: { nombreCompleto: nombre },
    });
  }

  // 3. Las 14 sedes / clientes (tal cual la hoja PARAMETROS, filas A27:A40)
  const nombresSedes = [
    'UPC Villa', 'UPC Monterrico', 'UPC San Isidro', 'UPC San Miguel',
    'UPN Comas', 'UPN Lima Centro', 'UPN Los Olivos', 'UPN SJL',
    'Cibertec', 'Alicorp Miraflores', 'Belcorp', 'UTP', 'GRD Lurin', 'Urbanova',
  ];

  for (const nombre of nombresSedes) {
    await prisma.sede.upsert({
      where: { nombre },
      update: {},
      create: { nombre },
    });
  }

  console.log('✅ Parámetros, supervisores y sedes cargados.');

  // 4. Asignaciones de ejemplo (filas reales tomadas de ASIGNACION SUPERVISORES)
  const supervisores = await prisma.supervisor.findMany();
  const sedes = await prisma.sede.findMany();

  const idSup = (nombre: string) => supervisores.find((s) => s.nombreCompleto === nombre)!.id;
  const idSede = (nombre: string) => sedes.find((s) => s.nombre === nombre)!.id;

  type FilaExcel = {
    sede: string;
    supervisor: string;
    tipo: 'PREVENTIVO' | 'CORRECTIVO';
    modalidad: 'CONTRATO' | 'POST_VENTA';
    inicio: string;
    fin: string;
  };

  const filas: FilaExcel[] = [
    { sede: 'UTP', supervisor: 'Arturo Dilas', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-01', fin: '2026-07-03' },
    { sede: 'UPC Monterrico', supervisor: 'Arturo Dilas', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-07-09', fin: '2026-07-09' },
    { sede: 'Alicorp Miraflores', supervisor: 'Cristhian Chavez', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-04', fin: '2026-07-10' },
    { sede: 'UPN SJL', supervisor: 'Cristhian Chavez', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-15', fin: '2026-07-15' },
    { sede: 'UPN Comas', supervisor: 'Digno Saldaña', tipo: 'PREVENTIVO', modalidad: 'POST_VENTA', inicio: '2026-06-29', fin: '2026-07-03' },
    { sede: 'UPC Monterrico', supervisor: 'Digno Saldaña', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-15', fin: '2026-07-19' },
    { sede: 'UPN Comas', supervisor: 'Digno Saldaña', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-23', fin: '2026-07-26' },
    { sede: 'Cibertec', supervisor: 'Edward Arenas', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-03', fin: '2026-07-07' },
    { sede: 'UPC San Miguel', supervisor: 'Edward Arenas', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-07-14', fin: '2026-07-14' },
    { sede: 'UPC Monterrico', supervisor: 'Edward Arenas', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-21', fin: '2026-07-23' },
    { sede: 'Urbanova', supervisor: 'Edy Ipanaque', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-07', fin: '2026-07-10' },
    { sede: 'UTP', supervisor: 'Edy Ipanaque', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-07-15', fin: '2026-07-18' },
    { sede: 'Cibertec', supervisor: 'Edy Ipanaque', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-07-25', fin: '2026-07-27' },
    { sede: 'UPN Lima Centro', supervisor: 'George Paez', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-03', fin: '2026-07-03' },
    { sede: 'GRD Lurin', supervisor: 'George Paez', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-15', fin: '2026-07-18' },
    { sede: 'Belcorp', supervisor: 'Giamcarlos Reat', tipo: 'PREVENTIVO', modalidad: 'POST_VENTA', inicio: '2026-06-28', fin: '2026-07-04' },
    { sede: 'UPN Comas', supervisor: 'Giamcarlos Reat', tipo: 'PREVENTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-16', fin: '2026-07-20' },
    { sede: 'UPN Los Olivos', supervisor: 'Giamcarlos Reat', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-07-25', fin: '2026-07-25' },
    { sede: 'GRD Lurin', supervisor: 'Hairo Luciano', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-06-30', fin: '2026-07-03' },
    { sede: 'Alicorp Miraflores', supervisor: 'Hairo Luciano', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-14', fin: '2026-07-20' },
    { sede: 'UPN Comas', supervisor: 'Hairo Luciano', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-24', fin: '2026-07-24' },
    { sede: 'UPN Lima Centro', supervisor: 'Jaime Ureta', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-03', fin: '2026-07-09' },
    { sede: 'UTP', supervisor: 'Jaime Ureta', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-07-14', fin: '2026-07-17' },
    { sede: 'Cibertec', supervisor: 'Jaime Ureta', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-28', fin: '2026-07-29' },
    { sede: 'UPN Lima Centro', supervisor: 'Jeiner Cadenas', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-06-25', fin: '2026-06-28' },
    { sede: 'Alicorp Miraflores', supervisor: 'Jeiner Cadenas', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-05', fin: '2026-07-09' },
    { sede: 'UPC San Miguel', supervisor: 'Luis Rivera', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-06-30', fin: '2026-06-30' },
    { sede: 'Urbanova', supervisor: 'Luis Rivera', tipo: 'PREVENTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-05', fin: '2026-07-08' },
    { sede: 'UPC San Isidro', supervisor: 'Luis Santisteban', tipo: 'PREVENTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-04', fin: '2026-07-10' },
    { sede: 'Cibertec', supervisor: 'Luis Santisteban', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-17', fin: '2026-07-21' },
    { sede: 'UPN Los Olivos', supervisor: 'Luis Santisteban', tipo: 'CORRECTIVO', modalidad: 'CONTRATO', inicio: '2026-08-01', fin: '2026-08-03' },
    { sede: 'UPC San Miguel', supervisor: 'Sergio Huaman', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-03', fin: '2026-07-06' },
    { sede: 'UPC San Miguel', supervisor: 'Sergio Huaman', tipo: 'PREVENTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-12', fin: '2026-07-14' },
    { sede: 'UPC Monterrico', supervisor: 'Sergio Huaman', tipo: 'CORRECTIVO', modalidad: 'POST_VENTA', inicio: '2026-07-25', fin: '2026-07-25' },
    { sede: 'Belcorp', supervisor: 'Waldir Reyes', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-06-30', fin: '2026-07-06' },
    { sede: 'GRD Lurin', supervisor: 'Waldir Reyes', tipo: 'PREVENTIVO', modalidad: 'CONTRATO', inicio: '2026-07-10', fin: '2026-07-12' },
  ];

  // Idempotente: limpiamos las asignaciones antes de insertar, para que el seed
  // sea repetible sin duplicar (a diferencia de supervisores/sedes que usan upsert).
  await prisma.asignacion.deleteMany({});

  for (const fila of filas) {
    await prisma.asignacion.create({
      data: {
        sedeId: idSede(fila.sede),
        supervisorId: idSup(fila.supervisor),
        tipoMantenimiento: fila.tipo,
        modalidad: fila.modalidad,
        fechaInicio: new Date(fila.inicio),
        fechaFin: new Date(fila.fin),
      },
    });
  }

  console.log(`✅ ${filas.length} asignaciones de ejemplo creadas.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
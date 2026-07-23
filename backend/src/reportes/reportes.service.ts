import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ParametrosSistema, Asignacion } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const MS_POR_DIA = 1000 * 60 * 60 * 24;

interface FiltrosGantt {
  desde?: string;
  hasta?: string;
  supervisorId?: number;
  sedeId?: number;
  mes?: string;
}

interface FiltrosProyeccion {
  desde?: string;
  hasta?: string;
  supervisorId?: number;
  sedeId?: number;
  mes?: string;
}

interface FiltrosCostoTotal {
  desde?: string;
  hasta?: string;
}

interface FiltrosFlujoMensual {
  meses?: number;
  supervisorId?: number;
  sedeId?: number;
}

/** Campos derivados de una asignación a partir de los parámetros vigentes. */
interface CamposDerivados {
  fechaEntregaInforme: Date;
  fechaConformidadCliente: Date;
  fechaEstimadaFacturacion: Date;
  diasEjecucion: number;
  costoManoObra: Prisma.Decimal; // se mantiene como Decimal hasta el JSON final
  mesFacturacion: string;
}

@Injectable()
export class ReportesService {
  constructor(private prisma: PrismaService) {}

  // ========================================================================
  // ENDPOINT 1: GANTT
  // ========================================================================
  async gantt(filtros: FiltrosGantt) {
    const hoy = new Date();

    // Ventana por defecto de 30 días (hoy-5 .. hoy+25), como la hoja GANTT del Excel.
    let desde = this.sumarDias(hoy, -5);
    let hasta = this.sumarDias(hoy, 25);

    // 'mes' (YYYY-MM) es un atajo que fija la ventana al mes completo...
    if (filtros.mes) {
      const rango = this.rangoDeMes(filtros.mes);
      desde = rango.primero;
      hasta = rango.ultimo;
    }
    // ...pero desde/hasta explícitos tienen prioridad sobre 'mes'.
    if (filtros.desde) desde = new Date(filtros.desde);
    if (filtros.hasta) hasta = new Date(filtros.hasta);

    return this.prisma.asignacion.findMany({
      where: {
        supervisorId: filtros.supervisorId,
        sedeId: filtros.sedeId,
        // Mismo test de solapamiento que valida choques en asignaciones.service.ts:
        // la asignación empieza antes de que acabe la ventana Y termina después de que empiece.
        fechaInicio: { lte: hasta },
        fechaFin: { gte: desde },
      },
      include: { supervisor: true, sede: true },
      orderBy: { fechaInicio: 'asc' },
    });
  }

  // ========================================================================
  // ENDPOINT 2: PROYECCION FACTURACION
  // ========================================================================
  async proyeccionFacturacion(filtros: FiltrosProyeccion) {
    const parametros = await this.obtenerParametros();

    const asignaciones = await this.prisma.asignacion.findMany({
      where: {
        supervisorId: filtros.supervisorId,
        sedeId: filtros.sedeId,
        ...this.filtroSolapamiento(filtros.desde, filtros.hasta),
      },
      include: { supervisor: true, sede: true },
    });

    let filas = asignaciones.map((asignacion) => {
      const d = this.derivar(asignacion, parametros);
      return {
        id: asignacion.id,
        sede: asignacion.sede,
        supervisor: asignacion.supervisor,
        tipoMantenimiento: asignacion.tipoMantenimiento,
        modalidad: asignacion.modalidad,
        fechaFinEjecucion: asignacion.fechaFin,
        fechaEntregaInforme: d.fechaEntregaInforme,
        fechaConformidadCliente: d.fechaConformidadCliente,
        fechaEstimadaFacturacion: d.fechaEstimadaFacturacion,
        diasEjecucion: d.diasEjecucion,
        precioDia: Number(parametros.precioDiaSupervisor),
        // Conversión a number SOLO aquí, en el objeto de respuesta final.
        costoTotalManoObra: d.costoManoObra.toNumber(),
        mesFacturacion: d.mesFacturacion,
      };
    });

    // Filtro opcional por mes de facturación (se calcula, así que se aplica en memoria).
    if (filtros.mes) {
      filas = filas.filter((f) => f.mesFacturacion === filtros.mes);
    }

    filas.sort(
      (a, b) => a.fechaEstimadaFacturacion.getTime() - b.fechaEstimadaFacturacion.getTime(),
    );

    return filas;
  }

  // ========================================================================
  // ENDPOINT 3: FLUJO MENSUAL
  // ========================================================================
  async flujoMensual(filtros: FiltrosFlujoMensual = {}) {
    const meses = filtros.meses ?? 12;
    const parametros = await this.obtenerParametros();
    // Mismo patrón de filtro que gantt/proyeccion: se aplica antes de agrupar,
    // así la ventana de 12 meses (con ceros incluidos) se conserva intacta.
    const asignaciones = await this.prisma.asignacion.findMany({
      where: {
        supervisorId: filtros.supervisorId,
        sedeId: filtros.sedeId,
      },
    });

    // Derivamos mes de facturación + costo de cada asignación una sola vez.
    const derivadas = asignaciones.map((a) => this.derivar(a, parametros));

    const hoy = new Date();
    const resultado: {
      mes: string;
      numServiciosAFacturar: number;
      costoManoObraTotal: number;
    }[] = [];

    // Desde el mes actual hacia adelante, incluyendo meses en 0 (no se omiten).
    for (let i = 0; i < meses; i++) {
      const fechaMes = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + i, 1));
      const mes = this.aMesFacturacion(fechaMes);

      const delMes = derivadas.filter((d) => d.mesFacturacion === mes);
      const costoTotal = delMes.reduce(
        (acc, d) => acc.plus(d.costoManoObra),
        new Prisma.Decimal(0),
      );

      resultado.push({
        mes,
        numServiciosAFacturar: delMes.length,
        costoManoObraTotal: costoTotal.toNumber(),
      });
    }

    return resultado;
  }

  // ========================================================================
  // ENDPOINT 4: COSTO TOTAL
  // ========================================================================
  async costoTotal(filtros: FiltrosCostoTotal) {
    const parametros = await this.obtenerParametros();
    const asignaciones = await this.prisma.asignacion.findMany();

    const desde = filtros.desde ? new Date(filtros.desde) : undefined;
    const hasta = filtros.hasta ? new Date(filtros.hasta) : undefined;

    let total = new Prisma.Decimal(0);
    let cantidad = 0;

    for (const asignacion of asignaciones) {
      const d = this.derivar(asignacion, parametros);
      // Se filtra por la fecha ESTIMADA DE FACTURACIÓN dentro del rango dado.
      if (desde && d.fechaEstimadaFacturacion < desde) continue;
      if (hasta && d.fechaEstimadaFacturacion > hasta) continue;

      total = total.plus(d.costoManoObra);
      cantidad++;
    }

    return {
      costoTotalManoObra: total.toNumber(), // number solo en el objeto final
      cantidadServicios: cantidad,
    };
  }

  // ========================================================================
  // LÓGICA DE NEGOCIO COMPARTIDA
  // ========================================================================

  /**
   * Calcula los campos derivados de una asignación según las fórmulas del Excel.
   * El costo se mantiene como Prisma.Decimal para no perder precisión de dinero;
   * la conversión a number ocurre únicamente en cada objeto de respuesta JSON.
   */
  private derivar(asignacion: Asignacion, parametros: ParametrosSistema): CamposDerivados {
    const fechaEntregaInforme = this.sumarDias(
      asignacion.fechaFin,
      parametros.diasElaboracionInforme,
    );
    const fechaConformidadCliente = this.sumarDias(
      fechaEntregaInforme,
      parametros.diasEsperaConformidad,
    );
    const fechaEstimadaFacturacion = this.sumarDias(
      fechaConformidadCliente,
      parametros.diasContabilidadFacturar,
    );

    const diasEjecucion = this.diferenciaEnDias(asignacion.fechaFin, asignacion.fechaInicio);

    // Cálculo de dinero con Decimal.times() para mantener precisión exacta.
    const costoManoObra = parametros.precioDiaSupervisor.times(diasEjecucion);

    return {
      fechaEntregaInforme,
      fechaConformidadCliente,
      fechaEstimadaFacturacion,
      diasEjecucion,
      costoManoObra,
      mesFacturacion: this.aMesFacturacion(fechaEstimadaFacturacion),
    };
  }

  /**
   * Lee la fila única de parámetros (id=1) DIRECTO vía Prisma para conservar
   * precioDiaSupervisor como Decimal (ParametrosService lo normaliza a number).
   */
  private async obtenerParametros(): Promise<ParametrosSistema> {
    const parametros = await this.prisma.parametrosSistema.findUnique({ where: { id: 1 } });
    if (!parametros) {
      throw new NotFoundException(
        'No existen parámetros del sistema (fila id=1). Ejecuta el seed.',
      );
    }
    return parametros;
  }

  /** Construye el where de solapamiento solo con los límites que se hayan dado. */
  private filtroSolapamiento(desde?: string, hasta?: string): Prisma.AsignacionWhereInput {
    const where: Prisma.AsignacionWhereInput = {};
    if (hasta) where.fechaInicio = { lte: new Date(hasta) };
    if (desde) where.fechaFin = { gte: new Date(desde) };
    return where;
  }

  // --- Helpers de fecha (todo en UTC porque las fechas son @db.Date) ---

  private sumarDias(fecha: Date, dias: number): Date {
    const resultado = new Date(fecha);
    resultado.setUTCDate(resultado.getUTCDate() + dias);
    return resultado;
  }

  private diferenciaEnDias(fechaFin: Date, fechaInicio: Date): number {
    // Días inclusivos (+1): el pago es por día de consignación asignado, así que
    // un servicio de un solo día (fechaInicio === fechaFin) cuenta como 1 día.
    return Math.round((fechaFin.getTime() - fechaInicio.getTime()) / MS_POR_DIA) + 1;
  }

  private aMesFacturacion(fecha: Date): string {
    const anio = fecha.getUTCFullYear();
    const mes = String(fecha.getUTCMonth() + 1).padStart(2, '0');
    return `${anio}-${mes}`;
  }

  /** Convierte "YYYY-MM" en el primer y último día (UTC) de ese mes. */
  private rangoDeMes(mes: string): { primero: Date; ultimo: Date } {
    const [anio, m] = mes.split('-').map(Number);
    return {
      primero: new Date(Date.UTC(anio, m - 1, 1)),
      ultimo: new Date(Date.UTC(anio, m, 0)), // día 0 del mes siguiente = último del actual
    };
  }
}

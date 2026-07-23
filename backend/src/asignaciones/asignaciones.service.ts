import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAsignacionDto } from './dto/create-asignacion.dto';
import { UpdateAsignacionDto } from './dto/update-asignacion.dto';

const MS_POR_DIA = 1000 * 60 * 60 * 24;

@Injectable()
export class AsignacionesService {
  constructor(private prisma: PrismaService) {}

  async listarTodos(filtros?: { supervisorId?: number; sedeId?: number }) {
    return this.prisma.asignacion.findMany({
      where: {
        supervisorId: filtros?.supervisorId,
        sedeId: filtros?.sedeId,
      },
      include: { supervisor: true, sede: true },
      orderBy: { fechaInicio: 'asc' },
    });
  }

  async buscarPorId(id: number) {
    const asignacion = await this.prisma.asignacion.findUnique({
      where: { id },
      include: { supervisor: true, sede: true },
    });

    if (!asignacion) {
      throw new NotFoundException(`Asignación ${id} no encontrada`);
    }

    return asignacion;
  }

  async crear(dto: CreateAsignacionDto) {
    // forzar es solo bandera de decisión; se separa para que NO llegue al data de Prisma.
    const { forzar = false, ...datos } = dto;

    const conflicto = await this.buscarConflicto(
      datos.supervisorId,
      datos.fechaInicio,
      datos.fechaFin,
    );

    // Sin forzar: devolvemos 409 con el detalle para que el frontend muestre la advertencia.
    if (conflicto && !forzar) {
      throw new ConflictException(this.construirMensajeConflicto(conflicto));
    }

    return this.prisma.asignacion.create({
      data: {
        sedeId: datos.sedeId,
        supervisorId: datos.supervisorId,
        tipoMantenimiento: datos.tipoMantenimiento,
        modalidad: datos.modalidad,
        fechaInicio: new Date(datos.fechaInicio),
        fechaFin: new Date(datos.fechaFin),
        // forzado = true solo si hubo choque detectado y se guardó a pesar de eso.
        forzado: Boolean(conflicto),
      },
      include: { supervisor: true, sede: true },
    });
  }

  async actualizar(id: number, dto: UpdateAsignacionDto) {
    const { forzar = false, ...datos } = dto;
    const actual = await this.buscarPorId(id);

    // Conserva el estado forzado previo salvo que re-evaluemos el choque.
    let forzado = actual.forzado;

    // Si cambian fechas o supervisor, re-validamos choque (excluyendo esta misma asignación).
    if (datos.supervisorId || datos.fechaInicio || datos.fechaFin) {
      const conflicto = await this.buscarConflicto(
        datos.supervisorId ?? actual.supervisorId,
        datos.fechaInicio ?? actual.fechaInicio.toISOString(),
        datos.fechaFin ?? actual.fechaFin.toISOString(),
        id, // excluimos la propia asignación de la validación
      );

      if (conflicto && !forzar) {
        throw new ConflictException(this.construirMensajeConflicto(conflicto));
      }

      forzado = Boolean(conflicto);
    }

    return this.prisma.asignacion.update({
      where: { id },
      data: {
        ...datos,
        fechaInicio: datos.fechaInicio ? new Date(datos.fechaInicio) : undefined,
        fechaFin: datos.fechaFin ? new Date(datos.fechaFin) : undefined,
        forzado,
      },
      include: { supervisor: true, sede: true },
    });
  }

  async eliminar(id: number) {
    await this.buscarPorId(id); // lanza 404 si no existe
    return this.prisma.asignacion.delete({ where: { id } });
  }

  /**
   * CU-04 enriquecido: devuelve todos los supervisores activos con:
   *  - disponible / conflicto respecto al slot [fechaInicio, fechaFin] que se quiere consignar.
   *  - diasAsignadosEnPeriodo: carga de trabajo dentro de la ventana [periodoDesde, periodoHasta]
   *    (por defecto ventana MÓVIL de 30 días desde hoy), contando solo la parte de cada
   *    asignación que se solapa con la ventana (días inclusivos).
   *  - nivelCarga: clasificación bajo/medio/alto contra el promedio del grupo (±20%).
   * Ordenado por diasAsignadosEnPeriodo ascendente (los más libres primero).
   */
  async consultarDisponibilidad(
    fechaInicio: string,
    fechaFin: string,
    periodoDesde?: string,
    periodoHasta?: string,
  ) {
    const hoy = this.aMedianocheUTC(new Date());
    // Ventana móvil de 30 días desde hoy (no un mes calendario) para evitar fronteras arbitrarias.
    const inicioPeriodo = this.aMedianocheUTC(periodoDesde ? new Date(periodoDesde) : hoy);
    const finPeriodo = this.aMedianocheUTC(
      periodoHasta ? new Date(periodoHasta) : this.sumarDias(hoy, 30),
    );

    const supervisores = await this.prisma.supervisor.findMany({
      where: { activo: true },
      orderBy: { nombreCompleto: 'asc' },
      include: {
        // Solo las asignaciones que tocan la ventana; el recorte fino se hace en memoria.
        asignaciones: {
          where: { fechaInicio: { lte: finPeriodo }, fechaFin: { gte: inicioPeriodo } },
          include: { sede: true },
        },
      },
    });

    // Primer pase: choque puntual (N consultas, aceptado) + carga en el periodo.
    const parciales = await Promise.all(
      supervisores.map(async (supervisor) => {
        const conflicto = await this.buscarConflicto(supervisor.id, fechaInicio, fechaFin);
        const diasAsignadosEnPeriodo = supervisor.asignaciones.reduce(
          (acc, a) =>
            acc + this.calcularDiasSolapados(a.fechaInicio, a.fechaFin, inicioPeriodo, finPeriodo),
          0,
        );
        return { supervisor, conflicto, diasAsignadosEnPeriodo };
      }),
    );

    // Promedio del grupo para clasificar la carga relativa.
    const promedio =
      parciales.reduce((acc, p) => acc + p.diasAsignadosEnPeriodo, 0) / (parciales.length || 1);

    const resultado = parciales.map((p) => ({
      id: p.supervisor.id,
      nombreCompleto: p.supervisor.nombreCompleto,
      disponible: !p.conflicto,
      conflicto: p.conflicto
        ? {
            asignacionId: p.conflicto.id,
            sede: p.conflicto.sede.nombre,
            fechaInicio: p.conflicto.fechaInicio,
            fechaFin: p.conflicto.fechaFin,
          }
        : null,
      diasAsignadosEnPeriodo: p.diasAsignadosEnPeriodo,
      nivelCarga: this.clasificarCarga(p.diasAsignadosEnPeriodo, promedio),
    }));

    // Más libres primero.
    resultado.sort((a, b) => a.diasAsignadosEnPeriodo - b.diasAsignadosEnPeriodo);
    return resultado;
  }

  /**
   * Busca una asignación del supervisor cuyo rango de fechas se solape con el
   * rango dado. Devuelve la asignación en conflicto (con su sede) o null.
   * Es la lógica central del CU-04, compartida por crear/actualizar/disponibilidad.
   */
  private async buscarConflicto(
    supervisorId: number,
    fechaInicio: string,
    fechaFin: string,
    idAExcluir?: number,
  ) {
    return this.prisma.asignacion.findFirst({
      where: {
        supervisorId,
        id: idAExcluir ? { not: idAExcluir } : undefined,
        fechaInicio: { lte: new Date(fechaFin) },
        fechaFin: { gte: new Date(fechaInicio) },
      },
      include: { sede: true },
    });
  }

  private construirMensajeConflicto(conflicto: {
    sede: { nombre: string };
    fechaInicio: Date;
    fechaFin: Date;
  }): string {
    return (
      `El supervisor ya tiene una asignación en ${conflicto.sede.nombre} ` +
      `del ${conflicto.fechaInicio.toISOString().slice(0, 10)} al ${conflicto.fechaFin.toISOString().slice(0, 10)}`
    );
  }

  /**
   * Días (inclusivos) en que el rango A se solapa con el rango B. Recorta con
   * max de los inicios y min de los fines; 0 si no hay intersección.
   */
  private calcularDiasSolapados(inicioA: Date, finA: Date, inicioB: Date, finB: Date): number {
    const inicio = Math.max(inicioA.getTime(), inicioB.getTime());
    const fin = Math.min(finA.getTime(), finB.getTime());
    if (inicio > fin) return 0;
    return Math.round((fin - inicio) / MS_POR_DIA) + 1; // +1: ambos extremos incluidos
  }

  /** Clasifica la carga respecto al promedio del grupo (±20%). */
  private clasificarCarga(dias: number, promedio: number): 'bajo' | 'medio' | 'alto' {
    if (promedio === 0) return 'medio'; // nadie tiene carga: no hay contra qué comparar
    if (dias <= promedio * 0.8) return 'bajo';
    if (dias >= promedio * 1.2) return 'alto';
    return 'medio';
  }

  private sumarDias(fecha: Date, dias: number): Date {
    const resultado = new Date(fecha);
    resultado.setUTCDate(resultado.getUTCDate() + dias);
    return resultado;
  }

  private aMedianocheUTC(fecha: Date): Date {
    return new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()));
  }
}

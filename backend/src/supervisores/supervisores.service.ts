import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSupervisorDto } from './dto/create-supervisor.dto';
import { UpdateSupervisorDto } from './dto/update-supervisor.dto';

@Injectable()
export class SupervisoresService {
  constructor(private prisma: PrismaService) {}

  async listarTodos() {
    return this.prisma.supervisor.findMany({
      orderBy: { nombreCompleto: 'asc' },
    });
  }

  async buscarPorId(id: number) {
    const supervisor = await this.prisma.supervisor.findUnique({
      where: { id },
    });

    if (!supervisor) {
      throw new NotFoundException(`Supervisor ${id} no encontrado`);
    }

    return supervisor;
  }

  async crear(dto: CreateSupervisorDto) {
    try {
      return await this.prisma.supervisor.create({
        data: {
          nombreCompleto: dto.nombreCompleto,
          activo: dto.activo,
        },
      });
    } catch (error) {
      throw this.traducirErrorDeNombreDuplicado(error, dto.nombreCompleto);
    }
  }

  async actualizar(id: number, dto: UpdateSupervisorDto) {
    await this.buscarPorId(id); // lanza 404 si no existe

    try {
      return await this.prisma.supervisor.update({
        where: { id },
        data: { ...dto },
      });
    } catch (error) {
      throw this.traducirErrorDeNombreDuplicado(error, dto.nombreCompleto);
    }
  }

  /**
   * Calendario día a día de un supervisor en el rango [desde, hasta]
   * (por defecto hoy .. hoy+90). Cada día indica si está ocupado por alguna
   * asignación y, si lo está, la sede y el tipo de mantenimiento (para el tooltip).
   */
  async obtenerCalendario(
    id: number,
    opciones: { desde?: string; hasta?: string; sedeId?: number; mes?: string } = {},
  ) {
    const supervisor = await this.buscarPorId(id); // lanza 404 si no existe

    const hoy = this.aMedianocheUTC(new Date());

    // Defaults: hoy .. hoy+90.
    let inicio = hoy;
    let fin = this.sumarDias(hoy, 90);

    // 'mes' (YYYY-MM) es un atajo que fija el rango al mes completo...
    if (opciones.mes) {
      const rango = this.rangoDeMes(opciones.mes);
      inicio = rango.primero;
      fin = rango.ultimo;
    }
    // ...pero desde/hasta explícitos tienen prioridad sobre 'mes'.
    if (opciones.desde) inicio = this.aMedianocheUTC(new Date(opciones.desde));
    if (opciones.hasta) fin = this.aMedianocheUTC(new Date(opciones.hasta));

    const asignaciones = await this.prisma.asignacion.findMany({
      where: {
        supervisorId: id,
        // Si se filtra por sede, los días en OTRAS sedes no traerán asignación
        // y por tanto saldrán como no ocupados en esta vista.
        ...(opciones.sedeId ? { sedeId: opciones.sedeId } : {}),
        fechaInicio: { lte: fin },
        fechaFin: { gte: inicio },
      },
      include: { sede: true },
      orderBy: { fechaInicio: 'asc' },
    });

    const dias: {
      fecha: string;
      ocupado: boolean;
      sede?: string;
      tipoMantenimiento?: string;
    }[] = [];

    // Un objeto por cada día del rango, ambos extremos incluidos.
    for (let dia = new Date(inicio); dia.getTime() <= fin.getTime(); dia = this.sumarDias(dia, 1)) {
      // Si por error de datos varias asignaciones cubren el día, se usa la primera.
      const ocupacion = asignaciones.find(
        (a) => dia.getTime() >= a.fechaInicio.getTime() && dia.getTime() <= a.fechaFin.getTime(),
      );
      dias.push({
        fecha: dia.toISOString().slice(0, 10),
        ocupado: Boolean(ocupacion),
        ...(ocupacion
          ? { sede: ocupacion.sede.nombre, tipoMantenimiento: ocupacion.tipoMantenimiento }
          : {}),
      });
    }

    return {
      supervisorId: supervisor.id,
      nombreCompleto: supervisor.nombreCompleto,
      dias,
    };
  }

  async eliminar(id: number) {
    await this.buscarPorId(id); // lanza 404 si no existe

    // No se puede eliminar físicamente si tiene asignaciones asociadas:
    // en ese caso desactivamos el supervisor (soft delete) para conservar el histórico.
    const asignacionesAsociadas = await this.prisma.asignacion.count({
      where: { supervisorId: id },
    });

    if (asignacionesAsociadas > 0) {
      return this.prisma.supervisor.update({
        where: { id },
        data: { activo: false },
      });
    }

    return this.prisma.supervisor.delete({ where: { id } });
  }

  /**
   * Si Prisma reporta violación de unicidad (P2002) sobre nombreCompleto,
   * lo traducimos a un 409 con mensaje claro; cualquier otro error se propaga.
   */
  private traducirErrorDeNombreDuplicado(error: unknown, nombre?: string): unknown {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return new ConflictException(
        `Ya existe un supervisor con el nombre "${nombre}"`,
      );
    }
    return error;
  }

  // --- Helpers de fecha (copia propia del módulo, en UTC porque son @db.Date) ---

  private sumarDias(fecha: Date, dias: number): Date {
    const resultado = new Date(fecha);
    resultado.setUTCDate(resultado.getUTCDate() + dias);
    return resultado;
  }

  private aMedianocheUTC(fecha: Date): Date {
    return new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()));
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

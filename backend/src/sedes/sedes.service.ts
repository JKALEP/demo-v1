import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSedeDto } from './dto/create-sede.dto';
import { UpdateSedeDto } from './dto/update-sede.dto';

@Injectable()
export class SedesService {
  constructor(private prisma: PrismaService) {}

  async listarTodos() {
    return this.prisma.sede.findMany({
      orderBy: { nombre: 'asc' },
    });
  }

  async buscarPorId(id: number) {
    const sede = await this.prisma.sede.findUnique({
      where: { id },
    });

    if (!sede) {
      throw new NotFoundException(`Sede ${id} no encontrada`);
    }

    return sede;
  }

  async crear(dto: CreateSedeDto) {
    try {
      return await this.prisma.sede.create({
        data: {
          nombre: dto.nombre,
          activo: dto.activo,
        },
      });
    } catch (error) {
      throw this.traducirErrorDeNombreDuplicado(error, dto.nombre);
    }
  }

  async actualizar(id: number, dto: UpdateSedeDto) {
    await this.buscarPorId(id); // lanza 404 si no existe

    try {
      return await this.prisma.sede.update({
        where: { id },
        data: { ...dto },
      });
    } catch (error) {
      throw this.traducirErrorDeNombreDuplicado(error, dto.nombre);
    }
  }

  async eliminar(id: number) {
    await this.buscarPorId(id); // lanza 404 si no existe

    // No se puede eliminar físicamente si tiene asignaciones asociadas:
    // en ese caso desactivamos la sede (soft delete) para conservar el histórico.
    const asignacionesAsociadas = await this.prisma.asignacion.count({
      where: { sedeId: id },
    });

    if (asignacionesAsociadas > 0) {
      return this.prisma.sede.update({
        where: { id },
        data: { activo: false },
      });
    }

    return this.prisma.sede.delete({ where: { id } });
  }

  /**
   * Si Prisma reporta violación de unicidad (P2002) sobre nombre,
   * lo traducimos a un 409 con mensaje claro; cualquier otro error se propaga.
   */
  private traducirErrorDeNombreDuplicado(error: unknown, nombre?: string): unknown {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return new ConflictException(
        `Ya existe una sede con el nombre "${nombre}"`,
      );
    }
    return error;
  }
}

import { Injectable } from '@nestjs/common';
import { ParametrosSistema } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateParametrosDto } from './dto/update-parametros.dto';

@Injectable()
export class ParametrosService {
  constructor(private prisma: PrismaService) {}

  async obtener() {
    const parametros = await this.prisma.parametrosSistema.findUnique({
      where: { id: 1 },
    });

    // Salvaguarda: la fila única (id=1) se crea en el seed, pero si por algún
    // motivo no existiera, la creamos con los valores por defecto del schema
    // en vez de lanzar 404.
    const fila =
      parametros ??
      (await this.prisma.parametrosSistema.create({ data: { id: 1 } }));

    return this.normalizar(fila);
  }

  async actualizar(dto: UpdateParametrosDto) {
    await this.obtener(); // garantiza que la fila id=1 exista antes de actualizar

    const actualizada = await this.prisma.parametrosSistema.update({
      where: { id: 1 },
      data: { ...dto },
    });

    return this.normalizar(actualizada);
  }

  /**
   * Convierte precioDiaSupervisor (Decimal de Prisma) a un number plano para
   * que el frontend lo use directo en cálculos, sin tener que convertirlo él.
   * Los campos "dias..." ya son Int, no requieren conversión.
   */
  private normalizar(parametros: ParametrosSistema) {
    return {
      ...parametros,
      precioDiaSupervisor: Number(parametros.precioDiaSupervisor),
    };
  }
}

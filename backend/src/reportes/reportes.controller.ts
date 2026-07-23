import { Controller, Get, Query } from '@nestjs/common';
import { ReportesService } from './reportes.service';

@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('gantt')
  gantt(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('supervisorId') supervisorId?: string,
    @Query('sedeId') sedeId?: string,
    @Query('mes') mes?: string,
  ) {
    return this.reportesService.gantt({
      desde,
      hasta,
      supervisorId: supervisorId ? Number(supervisorId) : undefined,
      sedeId: sedeId ? Number(sedeId) : undefined,
      mes,
    });
  }

  @Get('proyeccion-facturacion')
  proyeccionFacturacion(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('supervisorId') supervisorId?: string,
    @Query('sedeId') sedeId?: string,
    @Query('mes') mes?: string,
  ) {
    return this.reportesService.proyeccionFacturacion({
      desde,
      hasta,
      supervisorId: supervisorId ? Number(supervisorId) : undefined,
      sedeId: sedeId ? Number(sedeId) : undefined,
      mes,
    });
  }

  @Get('flujo-mensual')
  flujoMensual(
    @Query('meses') meses?: string,
    @Query('supervisorId') supervisorId?: string,
    @Query('sedeId') sedeId?: string,
  ) {
    return this.reportesService.flujoMensual({
      meses: meses ? Number(meses) : undefined,
      supervisorId: supervisorId ? Number(supervisorId) : undefined,
      sedeId: sedeId ? Number(sedeId) : undefined,
    });
  }

  @Get('costo-total')
  costoTotal(@Query('desde') desde?: string, @Query('hasta') hasta?: string) {
    return this.reportesService.costoTotal({ desde, hasta });
  }
}

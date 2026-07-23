import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, ParseIntPipe, BadRequestException,
} from '@nestjs/common';
import { AsignacionesService } from './asignaciones.service';
import { CreateAsignacionDto } from './dto/create-asignacion.dto';
import { UpdateAsignacionDto } from './dto/update-asignacion.dto';

@Controller('asignaciones')
export class AsignacionesController {
  constructor(private readonly asignacionesService: AsignacionesService) {}

  @Get()
  listarTodos(
    @Query('supervisorId') supervisorId?: string,
    @Query('sedeId') sedeId?: string,
  ) {
    return this.asignacionesService.listarTodos({
      supervisorId: supervisorId ? Number(supervisorId) : undefined,
      sedeId: sedeId ? Number(sedeId) : undefined,
    });
  }

  // IMPORTANTE: esta ruta va ANTES de ':id' para que no la capture ParseIntPipe.
  @Get('disponibilidad')
  consultarDisponibilidad(
    @Query('fechaInicio') fechaInicio?: string,
    @Query('fechaFin') fechaFin?: string,
    @Query('periodoDesde') periodoDesde?: string,
    @Query('periodoHasta') periodoHasta?: string,
  ) {
    if (!fechaInicio || !fechaFin) {
      throw new BadRequestException('fechaInicio y fechaFin son obligatorios');
    }
    return this.asignacionesService.consultarDisponibilidad(
      fechaInicio,
      fechaFin,
      periodoDesde,
      periodoHasta,
    );
  }

  @Get(':id')
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.asignacionesService.buscarPorId(id);
  }

  @Post()
  crear(@Body() dto: CreateAsignacionDto) {
    return this.asignacionesService.crear(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAsignacionDto) {
    return this.asignacionesService.actualizar(id, dto);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.asignacionesService.eliminar(id);
  }
}

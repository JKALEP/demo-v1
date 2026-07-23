import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, ParseIntPipe,
} from '@nestjs/common';
import { SupervisoresService } from './supervisores.service';
import { CreateSupervisorDto } from './dto/create-supervisor.dto';
import { UpdateSupervisorDto } from './dto/update-supervisor.dto';

@Controller('supervisores')
export class SupervisoresController {
  constructor(private readonly supervisoresService: SupervisoresService) {}

  @Get()
  listarTodos() {
    return this.supervisoresService.listarTodos();
  }

  @Get(':id')
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.supervisoresService.buscarPorId(id);
  }

  @Get(':id/calendario')
  obtenerCalendario(
    @Param('id', ParseIntPipe) id: number,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('sedeId') sedeId?: string,
    @Query('mes') mes?: string,
  ) {
    return this.supervisoresService.obtenerCalendario(id, {
      desde,
      hasta,
      sedeId: sedeId ? Number(sedeId) : undefined,
      mes,
    });
  }

  @Post()
  crear(@Body() dto: CreateSupervisorDto) {
    return this.supervisoresService.crear(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSupervisorDto) {
    return this.supervisoresService.actualizar(id, dto);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.supervisoresService.eliminar(id);
  }
}

import { Controller, Get, Patch, Body } from '@nestjs/common';
import { ParametrosService } from './parametros.service';
import { UpdateParametrosDto } from './dto/update-parametros.dto';

@Controller('parametros')
export class ParametrosController {
  constructor(private readonly parametrosService: ParametrosService) {}

  @Get()
  obtener() {
    return this.parametrosService.obtener();
  }

  @Patch()
  actualizar(@Body() dto: UpdateParametrosDto) {
    return this.parametrosService.actualizar(dto);
  }
}

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AsignacionesModule } from './asignaciones/asignaciones.module';
import { SupervisoresModule } from './supervisores/supervisores.module';
import { SedesModule } from './sedes/sedes.module';
import { ParametrosModule } from './parametros/parametros.module';
import { ReportesModule } from './reportes/reportes.module';

@Module({
  imports: [PrismaModule, AsignacionesModule, SupervisoresModule, SedesModule, ParametrosModule, ReportesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
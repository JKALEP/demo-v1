import { Module } from '@nestjs/common';
import { SupervisoresService } from './supervisores.service';
import { SupervisoresController } from './supervisores.controller';

@Module({
  controllers: [SupervisoresController],
  providers: [SupervisoresService],
})
export class SupervisoresModule {}

import {
  IsInt, IsIn, IsDateString, IsPositive, IsOptional, IsBoolean, Validate,
} from 'class-validator';
import { FechaFinNoAnteriorConstraint } from './fecha-fin-no-anterior.validator';

export class CreateAsignacionDto {
  @IsInt()
  @IsPositive()
  sedeId!: number;

  @IsInt()
  @IsPositive()
  supervisorId!: number;

  @IsIn(['PREVENTIVO', 'CORRECTIVO'])
  tipoMantenimiento!: 'PREVENTIVO' | 'CORRECTIVO';

  @IsIn(['CONTRATO', 'POST_VENTA'])
  modalidad!: 'CONTRATO' | 'POST_VENTA';

  @IsDateString()
  fechaInicio!: string;

  @IsDateString()
  @Validate(FechaFinNoAnteriorConstraint)
  fechaFin!: string;

  // Bandera de decisión (CU-04): si es true, guarda aunque haya choque de agenda.
  // NO se persiste en la tabla; se separa del data antes del create/update.
  @IsOptional()
  @IsBoolean()
  forzar?: boolean;
}
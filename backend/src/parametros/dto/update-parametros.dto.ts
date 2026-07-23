import { IsNumber, IsInt, Min, IsOptional } from 'class-validator';

export class UpdateParametrosDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  precioDiaSupervisor?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  diasElaboracionInforme?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  diasEsperaConformidad?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  diasContabilidadFacturar?: number;
}

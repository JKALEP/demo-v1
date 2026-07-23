import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

/**
 * Valida que fechaFin no sea anterior a fechaInicio dentro del mismo DTO.
 * Si falta alguna de las dos o el formato es inválido, no opina: de eso ya
 * se encargan @IsDateString y @IsOptional en cada campo.
 */
@ValidatorConstraint({ name: 'fechaFinNoAnterior', async: false })
export class FechaFinNoAnteriorConstraint implements ValidatorConstraintInterface {
  validate(fechaFin: unknown, args: ValidationArguments): boolean {
    const objeto = args.object as { fechaInicio?: string };
    if (typeof fechaFin !== 'string' || !objeto.fechaInicio) return true;
    return new Date(fechaFin).getTime() >= new Date(objeto.fechaInicio).getTime();
  }

  defaultMessage(): string {
    return 'fechaFin no puede ser anterior a fechaInicio';
  }
}

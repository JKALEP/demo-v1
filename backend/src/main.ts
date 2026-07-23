import { NestFactory } from '@nestjs/core';
import {
  ValidationPipe,
  HttpException,
  ExceptionFilter,
  Catch,
  ArgumentsHost,
} from '@nestjs/common';
import { AppModule } from './app.module';
import { AppPasswordGuard } from './comun/app-password.guard';

/**
 * Filtro global: las excepciones HTTP que lanzamos nosotros (NotFoundException,
 * ConflictException, BadRequestException de validación, etc.) se mantienen tal
 * cual, con el formato estándar de NestJS. Solo los errores INESPERADOS no
 * capturados se normalizan a { mensaje, codigo } para no filtrar el stack crudo.
 */
@Catch()
class FiltroExcepcionesGlobal implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const respuesta = host.switchToHttp().getResponse();

    if (exception instanceof HttpException) {
      return respuesta.status(exception.getStatus()).json(exception.getResponse());
    }

    console.error('Error no manejado:', exception);
    return respuesta.status(500).json({
      mensaje: 'Error interno del servidor',
      codigo: 500,
    });
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new FiltroExcepcionesGlobal());

  // Barrera de contraseña compartida en TODOS los endpoints.
  app.useGlobalGuards(new AppPasswordGuard());

  app.enableCors();

  await app.listen(3000);
}
bootstrap();

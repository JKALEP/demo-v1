import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';

/**
 * Guard global de secreto compartido: cada request debe traer el header
 * `X-App-Password` coincidiendo con la variable de entorno APP_PASSWORD.
 * No hay usuarios ni roles: es una barrera simple para toda la API.
 */
@Injectable()
export class AppPasswordGuard implements CanActivate {
  private readonly logger = new Logger(AppPasswordGuard.name);

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    // El preflight CORS (OPTIONS) no lleva headers custom; se deja pasar.
    if (request.method === 'OPTIONS') return true;

    const esperada = process.env.APP_PASSWORD;

    // Fail-closed: sin contraseña configurada, no se expone nada.
    if (!esperada) {
      this.logger.error('APP_PASSWORD no está definida: se rechazan todas las peticiones.');
      throw new UnauthorizedException();
    }

    const recibida = request.headers['x-app-password'];
    if (typeof recibida !== 'string' || !this.iguales(recibida, esperada)) {
      throw new UnauthorizedException();
    }

    return true;
  }

  /** Comparación en tiempo constante para no filtrar información por timing. */
  private iguales(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }
}

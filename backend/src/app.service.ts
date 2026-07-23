import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  estado() {
    return { sistema: 'HVC Supervisores API', estado: 'operativo' };
  }
}

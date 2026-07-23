// Tipos que reflejan EXACTAMENTE la forma de los datos del backend
// (NestJS + Prisma). No inventar campos: si el backend cambia, se cambia aquí.

// --- Enumeraciones (coinciden con los enums de Prisma / DTOs) ---

export type TipoMantenimiento = 'PREVENTIVO' | 'CORRECTIVO';

export type Modalidad = 'CONTRATO' | 'POST_VENTA';

/** Clasificación de carga que calcula el backend en /disponibilidad. */
export type NivelCarga = 'bajo' | 'medio' | 'alto';

// --- Entidades base ---
// Nota: las fechas viajan como string ISO 8601 en el JSON (p. ej.
// "2026-07-22T00:00:00.000Z"), aunque en la BD sean tipo Date.

export interface Supervisor {
  id: number;
  nombreCompleto: string;
  activo: boolean;
  creadoEn: string;
}

export interface Sede {
  id: number;
  nombre: string;
  activo: boolean;
  creadoEn: string;
}

/** Respuesta de GET /asignaciones (incluye supervisor y sede anidados). */
export interface Asignacion {
  id: number;
  sedeId: number;
  supervisorId: number;
  tipoMantenimiento: TipoMantenimiento;
  modalidad: Modalidad;
  fechaInicio: string;
  fechaFin: string;
  estado: string; // por defecto "PROGRAMADO"
  forzado: boolean;
  creadoEn: string;
  actualizadoEn: string;
  supervisor: Supervisor;
  sede: Sede;
}

// --- Disponibilidad (GET /asignaciones/disponibilidad) ---

/** Detalle del choque de agenda de un supervisor. Ojo: aquí `sede` es el
 *  NOMBRE (string), no el objeto Sede. Así lo devuelve el backend. */
export interface ConflictoDisponibilidad {
  asignacionId: number;
  sede: string;
  fechaInicio: string;
  fechaFin: string;
}

export interface SupervisorDisponibilidad {
  id: number;
  nombreCompleto: string;
  disponible: boolean;
  conflicto: ConflictoDisponibilidad | null;
  diasAsignadosEnPeriodo: number;
  nivelCarga: NivelCarga;
}

// --- Cuerpos de las peticiones (DTOs del backend) ---

/** Cuerpo de POST /asignaciones. */
export interface CrearAsignacionDto {
  sedeId: number;
  supervisorId: number;
  tipoMantenimiento: TipoMantenimiento;
  modalidad: Modalidad;
  fechaInicio: string; // "YYYY-MM-DD" o ISO completo
  fechaFin: string;
  /** Si es true, guarda aunque exista choque de agenda (evita el 409). */
  forzar?: boolean;
}

/** Cuerpo de PATCH /asignaciones/:id (todo opcional). */
export type ActualizarAsignacionDto = Partial<CrearAsignacionDto>;

// --- Parámetros de consulta ---

export interface ParametrosDisponibilidad {
  fechaInicio: string;
  fechaFin: string;
  periodoDesde?: string;
  periodoHasta?: string;
}

/** Parámetros de GET /reportes/gantt. `mes` (YYYY-MM) fija la ventana al mes
 *  completo; `desde`/`hasta` tienen prioridad sobre `mes` si se envían. */
export interface ParametrosGantt {
  mes?: string;
  desde?: string;
  hasta?: string;
  supervisorId?: number;
  sedeId?: number;
}

/** Parámetros de GET /reportes/proyeccion-facturacion. Todos opcionales;
 *  `mes` (YYYY-MM) filtra por el mes de facturación calculado. */
export interface ParametrosProyeccion {
  mes?: string;
  desde?: string;
  hasta?: string;
  supervisorId?: number;
  sedeId?: number;
}

// --- Reportes de facturación ---

/** Una fila de GET /reportes/proyeccion-facturacion. `sede` y `supervisor`
 *  vienen como objetos completos; los montos (precioDia, costoTotalManoObra)
 *  ya llegan como number plano (el backend convirtió el Decimal). */
export interface FilaProyeccionFacturacion {
  id: number;
  sede: Sede;
  supervisor: Supervisor;
  tipoMantenimiento: TipoMantenimiento;
  modalidad: Modalidad;
  fechaFinEjecucion: string;
  fechaEntregaInforme: string;
  fechaConformidadCliente: string;
  fechaEstimadaFacturacion: string;
  diasEjecucion: number;
  precioDia: number;
  costoTotalManoObra: number;
  mesFacturacion: string; // "YYYY-MM"
}

/** Una fila de GET /reportes/flujo-mensual (un objeto por mes). */
export interface FilaFlujoMensual {
  mes: string; // "YYYY-MM"
  numServiciosAFacturar: number;
  costoManoObraTotal: number;
}

/** Parámetros de GET /reportes/flujo-mensual. `supervisorId`/`sedeId` filtran
 *  las asignaciones antes de agrupar; la ventana de 12 meses (con ceros) se
 *  mantiene. */
export interface ParametrosFlujoMensual {
  meses?: number;
  supervisorId?: number;
  sedeId?: number;
}

// --- Parámetros del sistema (fila única, GET/PATCH /parametros) ---

export interface ParametrosSistema {
  id: number;
  /** El backend normaliza el Decimal a number plano. */
  precioDiaSupervisor: number;
  diasElaboracionInforme: number;
  diasEsperaConformidad: number;
  diasContabilidadFacturar: number;
  actualizadoEn: string;
}

/** Cuerpo de PATCH /parametros (todos opcionales). */
export interface ActualizarParametrosDto {
  precioDiaSupervisor?: number;
  diasElaboracionInforme?: number;
  diasEsperaConformidad?: number;
  diasContabilidadFacturar?: number;
}

// --- Calendario de un supervisor (GET /supervisores/:id/calendario) ---

export interface DiaCalendario {
  fecha: string; // "YYYY-MM-DD"
  ocupado: boolean;
  sede?: string; // nombre de la sede que lo ocupa ese día
  tipoMantenimiento?: string; // "PREVENTIVO" | "CORRECTIVO"
}

export interface CalendarioSupervisor {
  supervisorId: number;
  nombreCompleto: string;
  dias: DiaCalendario[];
}

// --- Error normalizado que exponen las llamadas del api/cliente ---

/** Forma consistente y tipada de TODO error de red/HTTP. Los componentes
 *  reciben esto ya limpio, sin tocar la respuesta cruda de axios. */
export interface ErrorApi {
  /** Marcador para distinguirlo de cualquier otro throw. */
  esErrorApi: true;
  /** Mensaje legible, listo para mostrar al usuario. */
  mensaje: string;
  /** Código HTTP (409, 404, 400, 500…) o null si fue error de red. */
  estado: number | null;
  /** Mensajes adicionales (p. ej. lista de errores de validación). */
  detalles?: string[];
}

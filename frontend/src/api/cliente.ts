import axios, { AxiosError } from 'axios';
import type {
  Asignacion,
  Sede,
  Supervisor,
  SupervisorDisponibilidad,
  CrearAsignacionDto,
  ActualizarAsignacionDto,
  ParametrosDisponibilidad,
  ParametrosGantt,
  ParametrosProyeccion,
  ParametrosFlujoMensual,
  FilaProyeccionFacturacion,
  FilaFlujoMensual,
  ParametrosSistema,
  ActualizarParametrosDto,
  CalendarioSupervisor,
  ErrorApi,
} from '../tipos';

// La URL del backend NO se hardcodea: viene de VITE_API_URL (archivo .env),
// con fallback a localhost:3000 para desarrollo. Al desplegar (Vercel/Render)
// basta con definir la variable de entorno, sin tocar el código.
const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const cliente = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// --- Contraseña compartida (secreto simple) --------------------------------
// Se guarda en sessionStorage: sobrevive a un F5, se pierde al cerrar la pestaña.

const CLAVE_CONTRASENA = 'hvc_app_password';

export function guardarContrasena(password: string): void {
  sessionStorage.setItem(CLAVE_CONTRASENA, password);
}

export function leerContrasena(): string | null {
  return sessionStorage.getItem(CLAVE_CONTRASENA);
}

export function borrarContrasena(): void {
  sessionStorage.removeItem(CLAVE_CONTRASENA);
}

// Adjunta el header X-App-Password (desde sessionStorage) en cada petición.
cliente.interceptors.request.use((config) => {
  const password = leerContrasena();
  if (password) config.headers['X-App-Password'] = password;
  return config;
});

// --- Normalización centralizada de errores -------------------------------
// El backend responde con dos formas posibles:
//   1. Excepciones HTTP de NestJS: { statusCode, message, error }
//      donde `message` es string (404/409) o string[] (validación 400).
//   2. Errores no manejados (500): { mensaje, codigo }.
// Además puede no haber respuesta (backend caído / sin red).
// El interceptor traduce TODO eso a un ErrorApi uniforme y tipado, para que
// ningún componente tenga que parsear la respuesta cruda de axios.

interface CuerpoErrorNest {
  statusCode?: number;
  message?: string | string[];
  error?: string;
}

interface CuerpoErrorInterno {
  mensaje?: string;
  codigo?: number;
}

function normalizarError(error: AxiosError): ErrorApi {
  // Caso sin respuesta: timeout, backend apagado, CORS, sin conexión…
  if (!error.response) {
    return {
      esErrorApi: true,
      mensaje: 'No se pudo conectar con el servidor. Verifica que el backend esté encendido.',
      estado: null,
    };
  }

  const estado = error.response.status;
  const data = error.response.data as CuerpoErrorNest & CuerpoErrorInterno;

  // Forma 1: excepción HTTP de NestJS con `message`.
  if (data && data.message !== undefined) {
    if (Array.isArray(data.message)) {
      return {
        esErrorApi: true,
        mensaje: data.message[0] ?? 'Datos inválidos.',
        estado,
        detalles: data.message,
      };
    }
    return { esErrorApi: true, mensaje: data.message, estado };
  }

  // Forma 2: error interno normalizado por el backend.
  if (data && data.mensaje !== undefined) {
    return { esErrorApi: true, mensaje: data.mensaje, estado };
  }

  // Cualquier otra cosa inesperada.
  return {
    esErrorApi: true,
    mensaje: `Ocurrió un error inesperado (código ${estado}).`,
    estado,
  };
}

cliente.interceptors.response.use(
  (respuesta) => respuesta,
  (error: AxiosError) => {
    // 401 con contraseña guardada = sesión inválida → volver al login.
    // (Si no hay contraseña guardada, es un intento de login: se deja pasar el
    //  error para que la pantalla muestre "contraseña incorrecta".)
    if (error.response?.status === 401 && leerContrasena()) {
      borrarContrasena();
      window.location.reload();
    }
    return Promise.reject(normalizarError(error));
  },
);

/** Type guard para reconocer un ErrorApi en los `catch` de los componentes. */
export function esErrorApi(valor: unknown): valor is ErrorApi {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    (valor as ErrorApi).esErrorApi === true
  );
}

/** Valida una contraseña contra el backend (GET / con el header explícito). */
export async function validarContrasena(password: string): Promise<boolean> {
  try {
    await cliente.get('/', { headers: { 'X-App-Password': password } });
    return true;
  } catch (error) {
    if (esErrorApi(error) && error.estado === 401) return false;
    throw error; // error de red u otro: que lo maneje la pantalla
  }
}

// --- Funciones de la API --------------------------------------------------
// Centralizan todas las llamadas HTTP. Los componentes nunca usan axios
// directo: piden datos o mandan cambios a través de estas funciones.

export async function obtenerAsignaciones(): Promise<Asignacion[]> {
  const { data } = await cliente.get<Asignacion[]>('/asignaciones');
  return data;
}

export async function obtenerDisponibilidad(
  params: ParametrosDisponibilidad,
): Promise<SupervisorDisponibilidad[]> {
  const { data } = await cliente.get<SupervisorDisponibilidad[]>(
    '/asignaciones/disponibilidad',
    { params },
  );
  return data;
}

export async function crearAsignacion(
  cuerpo: CrearAsignacionDto,
): Promise<Asignacion> {
  const { data } = await cliente.post<Asignacion>('/asignaciones', cuerpo);
  return data;
}

export async function actualizarAsignacion(
  id: number,
  cuerpo: ActualizarAsignacionDto,
): Promise<Asignacion> {
  const { data } = await cliente.patch<Asignacion>(`/asignaciones/${id}`, cuerpo);
  return data;
}

export async function eliminarAsignacion(id: number): Promise<void> {
  await cliente.delete(`/asignaciones/${id}`);
}

export async function obtenerGantt(params: ParametrosGantt): Promise<Asignacion[]> {
  const { data } = await cliente.get<Asignacion[]>('/reportes/gantt', { params });
  return data;
}

export async function obtenerSupervisores(): Promise<Supervisor[]> {
  const { data } = await cliente.get<Supervisor[]>('/supervisores');
  return data;
}

export async function obtenerSedes(): Promise<Sede[]> {
  const { data } = await cliente.get<Sede[]>('/sedes');
  return data;
}

// --- Gestión de supervisores y sedes (página Equipo) ---
// "Desactivar/Reactivar" se hace con PATCH { activo } (soft, reversible), no con
// DELETE. Así el registro siempre permanece visible como Activo/Inactivo.

export async function crearSupervisor(nombreCompleto: string): Promise<Supervisor> {
  const { data } = await cliente.post<Supervisor>('/supervisores', { nombreCompleto });
  return data;
}

export async function actualizarSupervisor(
  id: number,
  cambios: { nombreCompleto?: string; activo?: boolean },
): Promise<Supervisor> {
  const { data } = await cliente.patch<Supervisor>(`/supervisores/${id}`, cambios);
  return data;
}

export async function crearSede(nombre: string): Promise<Sede> {
  const { data } = await cliente.post<Sede>('/sedes', { nombre });
  return data;
}

export async function actualizarSede(
  id: number,
  cambios: { nombre?: string; activo?: boolean },
): Promise<Sede> {
  const { data } = await cliente.patch<Sede>(`/sedes/${id}`, cambios);
  return data;
}

export async function obtenerCalendarioSupervisor(
  id: number,
  mes: string,
): Promise<CalendarioSupervisor> {
  const { data } = await cliente.get<CalendarioSupervisor>(`/supervisores/${id}/calendario`, {
    params: { mes },
  });
  return data;
}

export async function obtenerProyeccionFacturacion(
  params: ParametrosProyeccion = {},
): Promise<FilaProyeccionFacturacion[]> {
  const { data } = await cliente.get<FilaProyeccionFacturacion[]>(
    '/reportes/proyeccion-facturacion',
    { params },
  );
  return data;
}

export async function obtenerFlujoMensual(
  params: ParametrosFlujoMensual = {},
): Promise<FilaFlujoMensual[]> {
  const { data } = await cliente.get<FilaFlujoMensual[]>('/reportes/flujo-mensual', {
    params: {
      meses: params.meses ?? 12,
      supervisorId: params.supervisorId,
      sedeId: params.sedeId,
    },
  });
  return data;
}

export async function obtenerParametros(): Promise<ParametrosSistema> {
  const { data } = await cliente.get<ParametrosSistema>('/parametros');
  return data;
}

export async function actualizarParametros(
  cuerpo: ActualizarParametrosDto,
): Promise<ParametrosSistema> {
  const { data } = await cliente.patch<ParametrosSistema>('/parametros', cuerpo);
  return data;
}

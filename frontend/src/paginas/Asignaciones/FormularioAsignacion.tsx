import { useEffect, useState } from 'react';
import type {
  Asignacion,
  Sede,
  SupervisorDisponibilidad,
  NivelCarga,
  TipoMantenimiento,
  Modalidad,
  CrearAsignacionDto,
} from '../../tipos';
import {
  obtenerSedes,
  obtenerDisponibilidad,
  crearAsignacion,
  actualizarAsignacion,
  esErrorApi,
} from '../../api/cliente';
import { aValorInput, formatearFecha, hoyValorInput } from '../../utilidades/fechas';
import LoadingSpinner from '../../componentes/LoadingSpinner';

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  /** Se llama tras crear/actualizar con éxito, para refrescar la lista. */
  onGuardado: () => void;
  /** Si viene, el formulario opera en modo edición; si no, en modo creación. */
  asignacionEditar?: Asignacion | null;
}

// Colores de la barra de carga según la clasificación del backend.
const colorBarra: Record<NivelCarga, string> = {
  bajo: 'bg-emerald-500',
  medio: 'bg-amber-500',
  alto: 'bg-rose-500',
};

const etiquetaCarga: Record<NivelCarga, string> = {
  bajo: 'Carga baja',
  medio: 'Carga media',
  alto: 'Carga alta',
};

export default function FormularioAsignacion({
  abierto,
  onCerrar,
  onGuardado,
  asignacionEditar,
}: Props) {
  const modoEdicion = Boolean(asignacionEditar);

  // --- Estado del formulario ---
  const [sedeId, setSedeId] = useState<number | ''>('');
  const [supervisorId, setSupervisorId] = useState<number | null>(null);
  const [tipoMantenimiento, setTipoMantenimiento] = useState<TipoMantenimiento>('PREVENTIVO');
  const [modalidad, setModalidad] = useState<Modalidad>('CONTRATO');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  // --- Datos auxiliares ---
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [disponibilidad, setDisponibilidad] = useState<SupervisorDisponibilidad[]>([]);
  const [cargandoDisponibilidad, setCargandoDisponibilidad] = useState(false);

  // --- Estado de envío / errores ---
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  // Cuando el backend responde 409, ofrecemos forzar el guardado.
  const [requiereForzar, setRequiereForzar] = useState(false);

  // Al abrir: cargar sedes y precargar valores si es edición.
  useEffect(() => {
    if (!abierto) return;

    setMensajeError(null);
    setRequiereForzar(false);

    obtenerSedes()
      .then(setSedes)
      .catch((e) => setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar sedes.'));

    if (asignacionEditar) {
      setSedeId(asignacionEditar.sedeId);
      setSupervisorId(asignacionEditar.supervisorId);
      setTipoMantenimiento(asignacionEditar.tipoMantenimiento);
      setModalidad(asignacionEditar.modalidad);
      setFechaInicio(aValorInput(asignacionEditar.fechaInicio));
      setFechaFin(aValorInput(asignacionEditar.fechaFin));
    } else {
      const hoy = hoyValorInput();
      setSedeId('');
      setSupervisorId(null);
      setTipoMantenimiento('PREVENTIVO');
      setModalidad('CONTRATO');
      setFechaInicio(hoy);
      setFechaFin(hoy);
    }
    // Solo al abrir o cambiar la asignación a editar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, asignacionEditar]);

  // Recalcular disponibilidad cada vez que cambian las fechas (si son válidas).
  useEffect(() => {
    if (!abierto) return;
    if (!fechaInicio || !fechaFin) {
      setDisponibilidad([]);
      return;
    }
    if (fechaFin < fechaInicio) {
      setDisponibilidad([]);
      return;
    }

    let cancelado = false;
    setCargandoDisponibilidad(true);
    obtenerDisponibilidad({ fechaInicio, fechaFin })
      .then((datos) => {
        if (!cancelado) setDisponibilidad(datos);
      })
      .catch((e) => {
        if (!cancelado) {
          setDisponibilidad([]);
          setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al consultar disponibilidad.');
        }
      })
      .finally(() => {
        if (!cancelado) setCargandoDisponibilidad(false);
      });

    return () => {
      cancelado = true;
    };
  }, [abierto, fechaInicio, fechaFin]);

  if (!abierto) return null;

  // Máximo de días para escalar las barras de carga de forma comparativa.
  const maxDias = Math.max(1, ...disponibilidad.map((s) => s.diasAsignadosEnPeriodo));

  const fechasInvalidas = Boolean(fechaInicio && fechaFin && fechaFin < fechaInicio);
  const formularioValido =
    sedeId !== '' && supervisorId !== null && fechaInicio !== '' && fechaFin !== '' && !fechasInvalidas;

  async function guardar(forzar: boolean) {
    // formularioValido garantiza sedeId: number y supervisorId: number
    // (TypeScript lo narrowa a través de este alias booleano).
    if (!formularioValido) return;

    setGuardando(true);
    setMensajeError(null);

    const cuerpo: CrearAsignacionDto = {
      sedeId,
      supervisorId,
      tipoMantenimiento,
      modalidad,
      fechaInicio,
      fechaFin,
      forzar,
    };

    try {
      if (asignacionEditar) {
        await actualizarAsignacion(asignacionEditar.id, cuerpo);
      } else {
        await crearAsignacion(cuerpo);
      }
      onGuardado();
      onCerrar();
    } catch (e) {
      if (esErrorApi(e)) {
        setMensajeError(e.mensaje);
        // 409 = choque de agenda: ofrecemos guardar forzando.
        setRequiereForzar(e.estado === 409);
      } else {
        setMensajeError('Ocurrió un error inesperado al guardar.');
      }
    } finally {
      setGuardando(false);
    }
  }

  // Al tocar algo tras un 409, escondemos la opción de forzar (datos cambiados).
  function alModificar() {
    if (requiereForzar) {
      setRequiereForzar(false);
      setMensajeError(null);
    }
  }

  const estiloCampo =
    'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 ' +
    'focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm"
      onClick={onCerrar}
    >
      <div
        className="my-8 w-full max-w-2xl rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-800">
            {modoEdicion ? 'Editar asignación' : 'Nueva asignación'}
          </h2>
          <button
            onClick={onCerrar}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>

        {/* Cuerpo */}
        <div className="space-y-5 px-6 py-5">
          {/* Sede + tipo + modalidad */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Sede</span>
              <select
                className={estiloCampo}
                value={sedeId}
                onChange={(e) => {
                  setSedeId(e.target.value ? Number(e.target.value) : '');
                  alModificar();
                }}
              >
                <option value="">Selecciona una sede…</option>
                {sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                Tipo de mantenimiento
              </span>
              <select
                className={estiloCampo}
                value={tipoMantenimiento}
                onChange={(e) => setTipoMantenimiento(e.target.value as TipoMantenimiento)}
              >
                <option value="PREVENTIVO">Preventivo</option>
                <option value="CORRECTIVO">Correctivo</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Modalidad</span>
              <select
                className={estiloCampo}
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value as Modalidad)}
              >
                <option value="CONTRATO">Contrato</option>
                <option value="POST_VENTA">Post-venta</option>
              </select>
            </label>
          </div>

          {/* Fechas */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Fecha de inicio</span>
              <input
                type="date"
                className={estiloCampo}
                value={fechaInicio}
                onChange={(e) => {
                  setFechaInicio(e.target.value);
                  alModificar();
                }}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Fecha de fin</span>
              <input
                type="date"
                min={fechaInicio || undefined}
                className={estiloCampo}
                value={fechaFin}
                onChange={(e) => {
                  setFechaFin(e.target.value);
                  alModificar();
                }}
              />
            </label>
          </div>
          {fechasInvalidas && (
            <p className="text-sm text-rose-600">
              La fecha de fin no puede ser anterior a la de inicio.
            </p>
          )}

          {/* Selector de supervisor con disponibilidad y carga */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Supervisor</span>
              {/* Refresco en segundo plano: la lista existente se mantiene visible. */}
              {cargandoDisponibilidad && disponibilidad.length > 0 && (
                <LoadingSpinner tamaño="sm" texto="Actualizando…" />
              )}
            </div>

            {!fechaInicio || !fechaFin || fechasInvalidas ? (
              <p className="rounded-lg bg-slate-50 px-3 py-4 text-sm text-slate-500">
                Elige un rango de fechas válido para ver qué supervisores están libres.
              </p>
            ) : cargandoDisponibilidad && disponibilidad.length === 0 ? (
              // Primera carga: reservamos la misma altura que la lista para no "saltar".
              <div className="flex h-72 items-center justify-center rounded-lg bg-slate-50">
                <LoadingSpinner texto="Consultando disponibilidad…" />
              </div>
            ) : disponibilidad.length === 0 ? (
              <p className="rounded-lg bg-slate-50 px-3 py-4 text-sm text-slate-500">
                No hay supervisores activos para mostrar.
              </p>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {disponibilidad.map((sup) => {
                  const seleccionado = supervisorId === sup.id;
                  const anchoBarra = Math.round((sup.diasAsignadosEnPeriodo / maxDias) * 100);
                  return (
                    <li key={sup.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSupervisorId(sup.id);
                          alModificar();
                        }}
                        className={`w-full rounded-lg border p-3 text-left transition ${
                          seleccionado
                            ? 'border-teal-500 bg-teal-50/60 ring-1 ring-teal-500/30'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium text-slate-800">{sup.nombreCompleto}</span>
                          {sup.disponible ? (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                              Disponible
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                              Ocupado
                            </span>
                          )}
                        </div>

                        {/* Barra de carga */}
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${colorBarra[sup.nivelCarga]}`}
                              style={{ width: `${anchoBarra}%` }}
                            />
                          </div>
                          <span className="w-28 shrink-0 text-right text-xs text-slate-500">
                            {sup.diasAsignadosEnPeriodo} día
                            {sup.diasAsignadosEnPeriodo === 1 ? '' : 's'} · {etiquetaCarga[sup.nivelCarga]}
                          </span>
                        </div>

                        {/* Detalle del choque, si lo hay */}
                        {sup.conflicto && (
                          <p className="mt-1.5 text-xs text-rose-600">
                            Choca con {sup.conflicto.sede}: {formatearFecha(sup.conflicto.fechaInicio)}{' '}
                            – {formatearFecha(sup.conflicto.fechaFin)}
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Error / advertencia de conflicto */}
          {mensajeError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3">
              <p className="text-sm text-rose-700">{mensajeError}</p>
              {requiereForzar && (
                <p className="mt-1 text-xs text-rose-600">
                  Puedes guardar de todos modos si decides forzar la asignación.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Pie con acciones */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button
            onClick={onCerrar}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Cancelar
          </button>

          {requiereForzar ? (
            <button
              onClick={() => guardar(true)}
              disabled={guardando}
              className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              {guardando ? 'Guardando…' : 'Guardar de todos modos'}
            </button>
          ) : (
            <button
              onClick={() => guardar(false)}
              disabled={!formularioValido || guardando}
              className="rounded-md bg-teal-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {guardando ? 'Guardando…' : modoEdicion ? 'Guardar cambios' : 'Crear asignación'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import type { Asignacion } from '../../tipos';
import { obtenerAsignaciones, eliminarAsignacion, esErrorApi } from '../../api/cliente';
import TablaAsignaciones from './TablaAsignaciones';
import FormularioAsignacion from './FormularioAsignacion';
import SkeletonTabla from '../../componentes/SkeletonTabla';
import FiltroMaestro, { type CampoFiltro, type ValorFiltro } from '../../componentes/FiltroMaestro';

type Filtros = Record<string, ValorFiltro>;

const FILTROS_VACIOS: Filtros = {
  sedeId: null,
  supervisorId: null,
  tipo: null,
  modalidad: null,
  desde: null,
  hasta: null,
};

export default function Asignaciones() {
  const [asignaciones, setAsignaciones] = useState<Asignacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  // Estado del formulario modal.
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [asignacionEditar, setAsignacionEditar] = useState<Asignacion | null>(null);

  // Id en proceso de eliminación (para feedback en la fila).
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);

  // Filtros aplicados (patrón "Aplicar" de FiltroMaestro; todo en cliente).
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);

  async function cargarAsignaciones() {
    setCargando(true);
    setMensajeError(null);
    try {
      const datos = await obtenerAsignaciones();
      setAsignaciones(datos);
    } catch (e) {
      setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar las asignaciones.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarAsignaciones();
  }, []);

  function abrirNueva() {
    setAsignacionEditar(null);
    setFormularioAbierto(true);
  }

  function abrirEdicion(asignacion: Asignacion) {
    setAsignacionEditar(asignacion);
    setFormularioAbierto(true);
  }

  async function eliminar(asignacion: Asignacion) {
    const ok = window.confirm(
      `¿Eliminar la asignación de ${asignacion.supervisor.nombreCompleto} en ${asignacion.sede.nombre}?`,
    );
    if (!ok) return;

    setEliminandoId(asignacion.id);
    setMensajeError(null);
    try {
      await eliminarAsignacion(asignacion.id);
      setAsignaciones((prev) => prev.filter((a) => a.id !== asignacion.id));
    } catch (e) {
      setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al eliminar la asignación.');
    } finally {
      setEliminandoId(null);
    }
  }

  // Opciones de los buscadores: se derivan de las asignaciones ya cargadas, para
  // no ofrecer filtros que darían una tabla vacía (y sin llamadas extra).
  const opcionesSede = useMemo(() => {
    const m = new Map<number, string>();
    for (const a of asignaciones) m.set(a.sede.id, a.sede.nombre);
    return [...m.entries()]
      .map(([id, nombre]) => ({ id, etiqueta: nombre }))
      .sort((x, y) => x.etiqueta.localeCompare(y.etiqueta));
  }, [asignaciones]);

  const opcionesSupervisor = useMemo(() => {
    const m = new Map<number, string>();
    for (const a of asignaciones) m.set(a.supervisor.id, a.supervisor.nombreCompleto);
    return [...m.entries()]
      .map(([id, nombre]) => ({ id, etiqueta: nombre }))
      .sort((x, y) => x.etiqueta.localeCompare(y.etiqueta));
  }, [asignaciones]);

  const campos = useMemo<CampoFiltro[]>(
    () => [
      { tipo: 'buscador', clave: 'sedeId', etiqueta: 'Sede', placeholder: 'Buscar sede…', opciones: opcionesSede },
      {
        tipo: 'buscador',
        clave: 'supervisorId',
        etiqueta: 'Supervisor',
        placeholder: 'Buscar supervisor…',
        opciones: opcionesSupervisor,
      },
      {
        tipo: 'select',
        clave: 'tipo',
        etiqueta: 'Tipo de mantenimiento',
        opciones: [
          { valor: 'PREVENTIVO', etiqueta: 'Preventivo' },
          { valor: 'CORRECTIVO', etiqueta: 'Correctivo' },
        ],
      },
      {
        tipo: 'select',
        clave: 'modalidad',
        etiqueta: 'Modalidad',
        opciones: [
          { valor: 'CONTRATO', etiqueta: 'Contrato' },
          { valor: 'POST_VENTA', etiqueta: 'Post-venta' },
        ],
      },
      { tipo: 'fecha', clave: 'desde', etiqueta: 'Desde' },
      { tipo: 'fecha', clave: 'hasta', etiqueta: 'Hasta' },
    ],
    [opcionesSede, opcionesSupervisor],
  );

  // Filtrado en cliente (AND). Desde/Hasta = solape del rango de la asignación.
  const asignacionesFiltradas = useMemo(() => {
    return asignaciones.filter((a) => {
      if (filtros.sedeId != null && a.sede.id !== filtros.sedeId) return false;
      if (filtros.supervisorId != null && a.supervisor.id !== filtros.supervisorId) return false;
      if (filtros.tipo != null && a.tipoMantenimiento !== filtros.tipo) return false;
      if (filtros.modalidad != null && a.modalidad !== filtros.modalidad) return false;
      const ini = a.fechaInicio.slice(0, 10);
      const fin = a.fechaFin.slice(0, 10);
      if (typeof filtros.desde === 'string' && filtros.desde && fin < filtros.desde) return false;
      if (typeof filtros.hasta === 'string' && filtros.hasta && ini > filtros.hasta) return false;
      return true;
    });
  }, [asignaciones, filtros]);

  return (
    <div className="px-5 py-4">
      <h1 className="mb-3 text-base font-semibold text-slate-900">Asignaciones</h1>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <FiltroMaestro campos={campos} valores={filtros} onAplicar={setFiltros} />
        <button
          onClick={abrirNueva}
          className="rounded-md bg-teal-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-teal-700"
        >
          + Nueva asignación
        </button>
      </div>

      {mensajeError && (
        <div className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {mensajeError}
        </div>
      )}

      {cargando ? (
        <SkeletonTabla columnas={7} />
      ) : (
        <TablaAsignaciones
          asignaciones={asignacionesFiltradas}
          onEditar={abrirEdicion}
          onEliminar={eliminar}
          eliminandoId={eliminandoId}
        />
      )}

      <FormularioAsignacion
        abierto={formularioAbierto}
        onCerrar={() => setFormularioAbierto(false)}
        onGuardado={cargarAsignaciones}
        asignacionEditar={asignacionEditar}
      />
    </div>
  );
}

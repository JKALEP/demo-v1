import { useEffect, useMemo, useState } from 'react';
import type { Supervisor, Sede } from '../../tipos';
import {
  obtenerSupervisores,
  obtenerSedes,
  crearSupervisor,
  actualizarSupervisor,
  crearSede,
  actualizarSede,
  esErrorApi,
} from '../../api/cliente';
import { useCalendario } from '../../componentes/CalendarioContexto';
import SkeletonTabla from '../../componentes/SkeletonTabla';
import TablaEquipo, { type FilaEquipo } from './TablaEquipo';
import FormularioEquipo from './FormularioEquipo';

type Pestania = 'supervisores' | 'sedes';

export default function Equipo() {
  const { abrir } = useCalendario();

  const [pestania, setPestania] = useState<Pestania>('supervisores');
  const [supervisores, setSupervisores] = useState<Supervisor[]>([]);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);

  // Modal de crear/editar.
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<FilaEquipo | null>(null);

  const esSup = pestania === 'supervisores';

  async function cargar() {
    setCargando(true);
    setMensajeError(null);
    try {
      const [sups, sds] = await Promise.all([obtenerSupervisores(), obtenerSedes()]);
      setSupervisores(sups);
      setSedes(sds);
    } catch (e) {
      setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar el equipo.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  const filas: FilaEquipo[] = useMemo(
    () =>
      esSup
        ? supervisores.map((s) => ({ id: s.id, nombre: s.nombreCompleto, activo: s.activo }))
        : sedes.map((s) => ({ id: s.id, nombre: s.nombre, activo: s.activo })),
    [esSup, supervisores, sedes],
  );

  function abrirNuevo() {
    setEditando(null);
    setModalAbierto(true);
  }

  function abrirEdicion(fila: FilaEquipo) {
    setEditando(fila);
    setModalAbierto(true);
  }

  async function guardar(nombre: string) {
    if (esSup) {
      if (editando) await actualizarSupervisor(editando.id, { nombreCompleto: nombre });
      else await crearSupervisor(nombre);
    } else {
      if (editando) await actualizarSede(editando.id, { nombre });
      else await crearSede(nombre);
    }
    await cargar();
  }

  async function cambiarEstado(fila: FilaEquipo, activo: boolean) {
    setProcesandoId(fila.id);
    setMensajeError(null);
    try {
      if (esSup) await actualizarSupervisor(fila.id, { activo });
      else await actualizarSede(fila.id, { activo });
      await cargar();
    } catch (e) {
      setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cambiar el estado.');
    } finally {
      setProcesandoId(null);
    }
  }

  const claseTab = (activa: boolean) =>
    `rounded-md px-3 py-1 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 ${
      activa ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
    }`;

  return (
    <div className="px-5 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-base font-semibold text-slate-900">Equipo</h1>
        <button
          onClick={abrirNuevo}
          className="rounded-md bg-teal-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-teal-700"
        >
          {esSup ? '+ Nuevo supervisor' : '+ Nueva sede'}
        </button>
      </div>

      {/* Pestañas */}
      <div className="mb-3 inline-flex gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
        <button className={claseTab(esSup)} onClick={() => setPestania('supervisores')}>
          Supervisores
        </button>
        <button className={claseTab(!esSup)} onClick={() => setPestania('sedes')}>
          Sedes
        </button>
      </div>

      {mensajeError && (
        <div className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {mensajeError}
        </div>
      )}

      {cargando ? (
        <SkeletonTabla columnas={3} />
      ) : (
        <TablaEquipo
          filas={filas}
          onEditar={abrirEdicion}
          onCambiarEstado={cambiarEstado}
          procesandoId={procesandoId}
          onNombreClic={esSup ? (f) => abrir({ id: f.id, nombre: f.nombre }) : undefined}
          textoVacio={esSup ? 'Aún no hay supervisores.' : 'Aún no hay sedes.'}
        />
      )}

      <FormularioEquipo
        abierto={modalAbierto}
        titulo={
          editando
            ? esSup
              ? 'Editar supervisor'
              : 'Editar sede'
            : esSup
              ? 'Nuevo supervisor'
              : 'Nueva sede'
        }
        etiquetaCampo={esSup ? 'Nombre completo' : 'Nombre de la sede'}
        valorInicial={editando?.nombre ?? ''}
        onGuardar={guardar}
        onCerrar={() => setModalAbierto(false)}
      />
    </div>
  );
}

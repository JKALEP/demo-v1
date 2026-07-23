import { useEffect, useMemo, useState } from 'react';
import type { FilaProyeccionFacturacion, FilaFlujoMensual } from '../../tipos';
import {
  obtenerProyeccionFacturacion,
  obtenerFlujoMensual,
  esErrorApi,
} from '../../api/cliente';
import { formatearSoles } from '../../utilidades/moneda';
import { formatearMesCorto } from '../../utilidades/fechas';
import LoadingSpinner from '../../componentes/LoadingSpinner';
import FiltroMaestro, { type CampoFiltro, type ValorFiltro } from '../../componentes/FiltroMaestro';
import GraficoFlujoMensual from './GraficoFlujoMensual';
import TablaProyeccion from './TablaProyeccion';

type Filtros = Record<string, ValorFiltro>;

const FILTROS_VACIOS: Filtros = { mes: null, sedeId: null, supervisorId: null };

/** Tarjeta simple de KPI, mismo lenguaje visual que el resto de la app. */
function Tarjeta({ etiqueta, valor, acento }: { etiqueta: string; valor: string; acento?: boolean }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{etiqueta}</p>
      <p className={`mt-1 text-xl font-semibold ${acento ? 'text-teal-700' : 'text-slate-900'}`}>
        {valor}
      </p>
    </div>
  );
}

export default function Facturacion() {
  const [proyeccion, setProyeccion] = useState<FilaProyeccionFacturacion[]>([]);
  const [flujo, setFlujo] = useState<FilaFlujoMensual[]>([]);
  const [cargando, setCargando] = useState(true); // carga inicial de la proyección
  const [cargandoFlujo, setCargandoFlujo] = useState(true); // refetch del gráfico
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);

  const supervisorId = typeof filtros.supervisorId === 'number' ? filtros.supervisorId : undefined;
  const sedeId = typeof filtros.sedeId === 'number' ? filtros.sedeId : undefined;

  // Proyección: se trae una sola vez; la tabla y los KPIs filtran en cliente.
  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    obtenerProyeccionFacturacion()
      .then((d) => {
        if (!cancelado) setProyeccion(d);
      })
      .catch((e) => {
        if (!cancelado) setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar la facturación.');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  // Flujo mensual: SÍ vuelve al backend cuando cambian sede/supervisor, para
  // conservar los 12 meses con ceros pero filtrados (Parte A del backend).
  useEffect(() => {
    let cancelado = false;
    setCargandoFlujo(true);
    obtenerFlujoMensual({ meses: 12, supervisorId, sedeId })
      .then((d) => {
        if (!cancelado) setFlujo(d);
      })
      .catch((e) => {
        if (!cancelado) setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar el flujo mensual.');
      })
      .finally(() => {
        if (!cancelado) setCargandoFlujo(false);
      });
    return () => {
      cancelado = true;
    };
  }, [supervisorId, sedeId]);

  // Filas visibles según los 3 filtros (mes filtra solo la tabla/KPIs, en cliente).
  const filas = useMemo(
    () =>
      proyeccion.filter(
        (f) =>
          (filtros.mes == null || f.mesFacturacion === filtros.mes) &&
          (filtros.sedeId == null || f.sede.id === filtros.sedeId) &&
          (filtros.supervisorId == null || f.supervisor.id === filtros.supervisorId),
      ),
    [proyeccion, filtros],
  );

  const kpis = useMemo(() => {
    const total = filas.reduce((acc, f) => acc + f.costoTotalManoObra, 0);
    const servicios = filas.length;
    const promedio = servicios > 0 ? total / servicios : 0;
    return { total, servicios, promedio };
  }, [filas]);

  // Opciones de filtro derivadas de la proyección ya cargada.
  const opcionesMes = useMemo(() => {
    const set = new Set(proyeccion.map((f) => f.mesFacturacion));
    return [...set].sort().map((m) => ({ valor: m, etiqueta: formatearMesCorto(m) }));
  }, [proyeccion]);

  const opcionesSede = useMemo(() => {
    const m = new Map<number, string>();
    for (const f of proyeccion) m.set(f.sede.id, f.sede.nombre);
    return [...m.entries()]
      .map(([id, nombre]) => ({ id, etiqueta: nombre }))
      .sort((x, y) => x.etiqueta.localeCompare(y.etiqueta));
  }, [proyeccion]);

  const opcionesSupervisor = useMemo(() => {
    const m = new Map<number, string>();
    for (const f of proyeccion) m.set(f.supervisor.id, f.supervisor.nombreCompleto);
    return [...m.entries()]
      .map(([id, nombre]) => ({ id, etiqueta: nombre }))
      .sort((x, y) => x.etiqueta.localeCompare(y.etiqueta));
  }, [proyeccion]);

  const campos = useMemo<CampoFiltro[]>(
    () => [
      { tipo: 'select', clave: 'mes', etiqueta: 'Mes de facturación', opciones: opcionesMes },
      { tipo: 'buscador', clave: 'sedeId', etiqueta: 'Sede', placeholder: 'Buscar sede…', opciones: opcionesSede },
      {
        tipo: 'buscador',
        clave: 'supervisorId',
        etiqueta: 'Supervisor',
        placeholder: 'Buscar supervisor…',
        opciones: opcionesSupervisor,
      },
    ],
    [opcionesMes, opcionesSede, opcionesSupervisor],
  );

  return (
    <div className="px-5 py-4">
      <h1 className="mb-3 text-base font-semibold text-slate-900">Facturación</h1>

      <div className="mb-3">
        <FiltroMaestro campos={campos} valores={filtros} onAplicar={setFiltros} />
      </div>

      {mensajeError && (
        <div className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {mensajeError}
        </div>
      )}

      {cargando ? (
        <LoadingSpinner fullPage texto="Cargando facturación…" />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Tarjeta etiqueta="Total a facturar" valor={formatearSoles(kpis.total)} acento />
            <Tarjeta etiqueta="Servicios proyectados" valor={String(kpis.servicios)} />
            <Tarjeta etiqueta="Promedio por servicio" valor={formatearSoles(kpis.promedio)} />
          </div>

          {/* Altura reservada para que el refetch del gráfico no "salte". */}
          {cargandoFlujo ? (
            <div className="flex min-h-[24rem] items-center justify-center rounded-lg border border-slate-200 bg-white">
              <LoadingSpinner texto="Cargando flujo mensual…" />
            </div>
          ) : (
            <GraficoFlujoMensual datos={flujo} />
          )}

          <TablaProyeccion filas={filas} />
        </div>
      )}
    </div>
  );
}

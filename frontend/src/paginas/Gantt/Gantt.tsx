import { useEffect, useMemo, useState } from 'react';
import type { Asignacion, Sede, Supervisor } from '../../tipos';
import { obtenerGantt, obtenerSupervisores, obtenerSedes, esErrorApi } from '../../api/cliente';
import LoadingSpinner from '../../componentes/LoadingSpinner';
import SelectorMes from '../../componentes/SelectorMes';
import GanttCuadricula from './GanttCuadricula';
import PanelGantt from './PanelGantt';

/** Mes actual en formato "YYYY-MM" (para el valor por defecto del selector). */
function mesActual(): string {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
}

export default function Gantt() {
  const [mes, setMes] = useState(mesActual);
  const [asignaciones, setAsignaciones] = useState<Asignacion[]>([]);
  const [supervisores, setSupervisores] = useState<Supervisor[]>([]);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [supervisoresSel, setSupervisoresSel] = useState<number[]>([]);
  const [sedesSel, setSedesSel] = useState<number[]>([]);

  // "YYYY-MM-DD" de hoy: la cuadrícula marca esa columna si cae en el mes visible.
  const hoyStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    if (!mes) return;
    let cancelado = false;

    setCargando(true);
    setMensajeError(null);
    Promise.all([obtenerGantt({ mes }), obtenerSupervisores(), obtenerSedes()])
      .then(([asigns, sups, sds]) => {
        if (cancelado) return;
        setAsignaciones(asigns);
        setSupervisores(sups);
        setSedes(sds);
      })
      .catch((e) => {
        if (cancelado) return;
        setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar el Gantt.');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [mes]);

  // Filtro de supervisor (multi): 0 marcados → todas las filas; 1+ → solo esas.
  const supervisoresVisibles = useMemo(
    () =>
      supervisoresSel.length === 0
        ? supervisores
        : supervisores.filter((s) => supervisoresSel.includes(s.id)),
    [supervisores, supervisoresSel],
  );

  // Resumen en vivo: días recortados al mes visible (inclusivos) sobre las
  // asignaciones de los supervisores visibles. El filtro de sede NO lo afecta
  // (solo recolorea, no oculta).
  const resumen = useMemo(() => {
    const idsVisibles = new Set(supervisoresVisibles.map((s) => s.id));
    const visibles = asignaciones.filter((a) => idsVisibles.has(a.supervisorId));

    const [anio, m] = mes.split('-').map(Number);
    const inicioMes = Date.UTC(anio, m - 1, 1);
    const finMes = Date.UTC(anio, m, 0); // día 0 del mes siguiente = último del actual
    const MS_POR_DIA = 86400000;

    function diasEnMes(a: Asignacion): number {
      const ini = Math.max(Date.parse(a.fechaInicio), inicioMes);
      const fin = Math.min(Date.parse(a.fechaFin), finMes);
      if (ini > fin) return 0;
      return Math.round((fin - ini) / MS_POR_DIA) + 1; // inclusivo
    }

    let diasTotales = 0;
    const sedesSet = new Set<number>();
    const porSup = new Map<number, { nombre: string; dias: number }>();

    for (const a of visibles) {
      const d = diasEnMes(a);
      diasTotales += d;
      sedesSet.add(a.sedeId);
      const acc = porSup.get(a.supervisorId) ?? { nombre: a.supervisor.nombreCompleto, dias: 0 };
      acc.dias += d;
      porSup.set(a.supervisorId, acc);
    }

    let mayorCarga: { nombre: string; dias: number } | null = null;
    for (const v of porSup.values()) {
      if (!mayorCarga || v.dias > mayorCarga.dias) mayorCarga = v;
    }

    return { diasTotales, servicios: visibles.length, sedesDistintas: sedesSet.size, mayorCarga };
  }, [asignaciones, supervisoresVisibles, mes]);

  return (
    <div className="px-5 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-base font-semibold text-slate-900">Gantt</h1>
        <SelectorMes mes={mes} onCambio={setMes} />
      </div>

      {mensajeError && (
        <div className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {mensajeError}
        </div>
      )}

      {cargando ? (
        <LoadingSpinner fullPage texto="Cargando Gantt…" />
      ) : (
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            {asignaciones.length === 0 && (
              <p className="mb-3 text-sm text-slate-500">
                No hay asignaciones en este mes. Se muestran los supervisores sin ocupación.
              </p>
            )}
            <GanttCuadricula
              supervisores={supervisoresVisibles}
              asignaciones={asignaciones}
              mes={mes}
              sedesSeleccionadas={sedesSel}
              hoyStr={hoyStr}
            />
            <p className="mt-3 text-xs text-slate-400">
              Las celdas con trama diagonal y borde marcan días con más de una asignación (solape);
              pasa el mouse para ver el detalle de cada una.
            </p>
          </div>

          <PanelGantt
            supervisores={supervisores.map((s) => ({ id: s.id, etiqueta: s.nombreCompleto }))}
            sedes={sedes}
            supervisoresAplicados={supervisoresSel}
            sedesAplicadas={sedesSel}
            onAplicar={(sup, sds) => {
              setSupervisoresSel(sup);
              setSedesSel(sds);
            }}
            resumen={resumen}
          />
        </div>
      )}
    </div>
  );
}

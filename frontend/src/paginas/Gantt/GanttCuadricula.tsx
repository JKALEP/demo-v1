import { useMemo } from 'react';
import type { Asignacion, Supervisor } from '../../tipos';
import { colorDeSede } from '../../utilidades/colores';
import { etiquetaTipoMantenimiento, etiquetaModalidad } from '../../utilidades/etiquetas';
import { useCalendario } from '../../componentes/CalendarioContexto';

interface Props {
  supervisores: Supervisor[];
  asignaciones: Asignacion[];
  /** Mes visible en formato "YYYY-MM". */
  mes: string;
  /** Sedes marcadas: cada una toma su color; el resto ocupado queda atenuado. */
  sedesSeleccionadas: number[];
  /** "YYYY-MM-DD" de hoy; si cae en el mes visible, se marca esa columna. */
  hoyStr: string | null;
}

// Iniciales de día de semana en español, indexadas por getUTCDay (0 = domingo).
const INICIAL_DIA = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

// Hatch diagonal que se superpone al color para marcar los días con MÁS de una
// asignación (solape / choque forzado).
const HATCH_SOLAPE =
  'repeating-linear-gradient(45deg, rgba(255,255,255,0.65) 0, rgba(255,255,255,0.65) 1.5px, transparent 1.5px, transparent 5px)';

// Sin sedes marcadas, las celdas ocupadas usan un color neutro. Con sedes
// marcadas, cada una toma su color de paleta y el resto queda gris atenuado.
const COLOR_NEUTRO = '#14b8a6'; // teal-500
const COLOR_ATENUADO = '#cbd5e1'; // slate-300

interface DiaColumna {
  dia: number;
  fechaStr: string; // "YYYY-MM-DD"
  inicial: string; // inicial del día de semana (L, M, X…)
  esFinDe: boolean;
  esHoy: boolean;
}

export default function GanttCuadricula({
  supervisores,
  asignaciones,
  mes,
  sedesSeleccionadas,
  hoyStr,
}: Props) {
  // Columnas del mes: un día por columna.
  const dias = useMemo<DiaColumna[]>(() => {
    const [anio, mesNum] = mes.split('-').map(Number);
    const totalDias = new Date(Date.UTC(anio, mesNum, 0)).getUTCDate();
    return Array.from({ length: totalDias }, (_, i) => {
      const dia = i + 1;
      const fecha = new Date(Date.UTC(anio, mesNum - 1, dia));
      const diaSemana = fecha.getUTCDay();
      const fechaStr = `${mes}-${String(dia).padStart(2, '0')}`;
      return {
        dia,
        fechaStr,
        inicial: INICIAL_DIA[diaSemana],
        esFinDe: diaSemana === 0 || diaSemana === 6,
        esHoy: hoyStr != null && fechaStr === hoyStr,
      };
    });
  }, [mes, hoyStr]);

  // Asignaciones agrupadas por supervisor (ordenadas por fecha de inicio).
  const porSupervisor = useMemo(() => {
    const mapa = new Map<number, Asignacion[]>();
    for (const a of asignaciones) {
      const lista = mapa.get(a.supervisorId) ?? [];
      lista.push(a);
      mapa.set(a.supervisorId, lista);
    }
    for (const lista of mapa.values()) {
      lista.sort((x, y) => x.fechaInicio.localeCompare(y.fechaInicio));
    }
    return mapa;
  }, [asignaciones]);

  const sedesMarcadas = useMemo(() => new Set(sedesSeleccionadas), [sedesSeleccionadas]);
  const { abrir } = useCalendario();

  const claseCeldaBase = 'w-7 h-7 border-b border-r border-slate-200 p-0';

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="border-separate border-spacing-0 text-xs">
        <thead>
          <tr>
            {/* Esquina: fija en top y left a la vez. */}
            <th className="sticky left-0 top-0 z-30 w-44 border-b border-r border-slate-200 bg-white px-3 py-2 text-left font-semibold text-slate-500">
              Supervisor
            </th>
            {dias.map((d) => (
              <th
                key={d.dia}
                className={`sticky top-0 z-20 w-7 border-b border-r border-slate-200 px-0 py-1 text-center font-medium ${
                  d.esFinDe ? 'bg-slate-100 text-slate-400' : 'bg-white text-slate-500'
                } ${d.esHoy ? 'border-l-2 border-l-red-500' : ''}`}
              >
                <div className="text-[10px] leading-none text-slate-400">{d.inicial}</div>
                <div className={`leading-tight ${d.esHoy ? 'font-bold text-red-600' : ''}`}>{d.dia}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {supervisores.map((sup) => {
            const suyas = porSupervisor.get(sup.id) ?? [];
            return (
              <tr key={sup.id}>
                {/* Nombre: fijo a la izquierda; enlaza al calendario individual. */}
                <th
                  scope="row"
                  className="sticky left-0 z-10 w-44 border-b border-r border-slate-200 bg-white px-3 py-1 text-left font-normal"
                >
                  <button
                    type="button"
                    onClick={() => abrir({ id: sup.id, nombre: sup.nombreCompleto })}
                    title={`Ver calendario de ${sup.nombreCompleto}`}
                    className="block w-full truncate text-left text-slate-700 transition hover:text-teal-700 focus-visible:outline-none focus-visible:text-teal-700"
                  >
                    {sup.nombreCompleto}
                  </button>
                </th>

                {dias.map((d) => {
                  // Asignaciones de este supervisor que cubren este día.
                  const delDia = suyas.filter(
                    (a) =>
                      a.fechaInicio.slice(0, 10) <= d.fechaStr &&
                      d.fechaStr <= a.fechaFin.slice(0, 10),
                  );

                  const claseHoy = d.esHoy ? 'border-l-2 border-l-red-500' : '';

                  if (delDia.length === 0) {
                    return (
                      <td
                        key={d.dia}
                        className={`${claseCeldaBase} ${claseHoy} ${d.esFinDe ? 'bg-slate-100/70' : ''}`}
                      />
                    );
                  }

                  // Color: neutro si no hay sedes marcadas; si las hay, la sede
                  // marcada toma su color y el resto de celdas quedan atenuadas.
                  let color: string;
                  if (sedesMarcadas.size === 0) {
                    color = COLOR_NEUTRO;
                  } else {
                    const deSedeMarcada = delDia.find((a) => sedesMarcadas.has(a.sedeId));
                    color = deSedeMarcada ? colorDeSede(deSedeMarcada.sedeId) : COLOR_ATENUADO;
                  }

                  const solape = delDia.length > 1;
                  // Tooltip: lista TODAS las asignaciones que caen ese día.
                  const titulo = delDia
                    .map(
                      (a) =>
                        `${a.sede.nombre} — ${etiquetaTipoMantenimiento[a.tipoMantenimiento]} (${etiquetaModalidad[a.modalidad]})`,
                    )
                    .join('\n');

                  return (
                    <td
                      key={d.dia}
                      title={titulo}
                      className={`${claseCeldaBase} ${claseHoy} ${
                        solape ? 'outline outline-2 -outline-offset-2 outline-slate-900/70' : ''
                      }`}
                      style={{
                        backgroundColor: color,
                        backgroundImage: solape ? HATCH_SOLAPE : undefined,
                      }}
                    />
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

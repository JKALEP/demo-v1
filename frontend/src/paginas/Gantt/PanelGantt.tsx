import { useState } from 'react';
import ListaCheckboxBuscable, { type OpcionCheckbox } from '../../componentes/ListaCheckboxBuscable';
import { colorDeSede } from '../../utilidades/colores';

export interface ResumenGantt {
  diasTotales: number;
  servicios: number;
  sedesDistintas: number;
  mayorCarga: { nombre: string; dias: number } | null;
}

interface Props {
  supervisores: OpcionCheckbox[];
  sedes: { id: number; nombre: string }[];
  /** Valores YA APLICADOS (los que usa la cuadrícula). Sirven para la leyenda,
   *  para inicializar el borrador y para saber si hay cambios pendientes. */
  supervisoresAplicados: number[];
  sedesAplicadas: number[];
  /** Se llama solo al presionar "Aplicar", con el borrador actual. */
  onAplicar: (supervisores: number[], sedes: number[]) => void;
  resumen: ResumenGantt;
}

/** Igualdad de dos listas de ids sin importar el orden. */
function mismosIds(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x));
}

function FilaResumen({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-500">{etiqueta}</dt>
      <dd className="text-right font-semibold text-slate-800">{children}</dd>
    </div>
  );
}

export default function PanelGantt({
  supervisores,
  sedes,
  supervisoresAplicados,
  sedesAplicadas,
  onAplicar,
  resumen,
}: Props) {
  // Los checkboxes editan SOLO el borrador; la cuadrícula no cambia hasta "Aplicar".
  const [borradorSup, setBorradorSup] = useState<number[]>(supervisoresAplicados);
  const [borradorSedes, setBorradorSedes] = useState<number[]>(sedesAplicadas);

  const sedesLista: OpcionCheckbox[] = sedes.map((s) => ({ id: s.id, etiqueta: s.nombre }));
  // La leyenda refleja lo APLICADO (lo que está pintado), no el borrador.
  const sedesEnLeyenda = sedes.filter((s) => sedesAplicadas.includes(s.id));

  const hayPendientes =
    !mismosIds(borradorSup, supervisoresAplicados) || !mismosIds(borradorSedes, sedesAplicadas);
  const hayBorrador = borradorSup.length > 0 || borradorSedes.length > 0;

  return (
    <aside className="w-[300px] shrink-0 self-start space-y-5 rounded-lg border border-slate-200 bg-white p-4">
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Filtros</h2>
          {hayBorrador && (
            <button
              type="button"
              onClick={() => {
                setBorradorSup([]);
                setBorradorSedes([]);
              }}
              className="text-xs font-medium text-slate-500 transition hover:text-rose-600"
            >
              Limpiar
            </button>
          )}
        </div>

        <div className="mt-3">
          <p className="mb-1.5 text-sm font-medium text-slate-700">Supervisor</p>
          <ListaCheckboxBuscable
            opciones={supervisores}
            seleccion={borradorSup}
            onCambio={setBorradorSup}
            placeholder="Buscar supervisor…"
          />
        </div>

        <div className="mt-4">
          <p className="mb-1.5 text-sm font-medium text-slate-700">Sede</p>
          <ListaCheckboxBuscable
            opciones={sedesLista}
            seleccion={borradorSedes}
            onCambio={setBorradorSedes}
            placeholder="Buscar sede…"
          />
          {sedesEnLeyenda.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5">
              {sedesEnLeyenda.map((s) => (
                <span key={s.id} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span
                    className="inline-block h-3 w-3 rounded-sm ring-1 ring-inset ring-black/10"
                    style={{ backgroundColor: colorDeSede(s.id) }}
                  />
                  {s.nombre}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Aplicación diferida: la cuadrícula/resumen solo cambian al presionar aquí. */}
        <div className="mt-4">
          {hayPendientes && <p className="mb-2 text-xs text-amber-600">Cambios sin aplicar.</p>}
          <button
            type="button"
            onClick={() => onAplicar(borradorSup, borradorSedes)}
            disabled={!hayPendientes}
            className="w-full rounded-md bg-teal-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Aplicar filtros
          </button>
        </div>
      </section>

      <section className="border-t border-slate-200 pt-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Resumen</h2>
        {/* Mejora futura (no implementar aún): si hay sedes seleccionadas, añadir
            aquí una 2ª línea "De estas sedes: X días, Y servicios". */}
        <dl className="mt-3 space-y-2 text-sm">
          <FilaResumen etiqueta="Días totales">
            <span className="tabular-nums">{resumen.diasTotales}</span>
          </FilaResumen>
          <FilaResumen etiqueta="Servicios">
            <span className="tabular-nums">{resumen.servicios}</span>
          </FilaResumen>
          <FilaResumen etiqueta="Sedes">
            <span className="tabular-nums">{resumen.sedesDistintas}</span>
          </FilaResumen>
          <FilaResumen etiqueta="Mayor carga">
            {resumen.mayorCarga ? (
              <>
                {resumen.mayorCarga.nombre}{' '}
                <span className="font-normal text-slate-500">({resumen.mayorCarga.dias} d)</span>
              </>
            ) : (
              '—'
            )}
          </FilaResumen>
        </dl>
      </section>
    </aside>
  );
}

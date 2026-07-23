import { useEffect, useRef, useState } from 'react';
import ComboboxBuscador, { type OpcionBuscador } from './ComboboxBuscador';

/** Valor de un filtro: id (buscador), texto (select/fecha) o nada. */
export type ValorFiltro = number | string | null;

export interface OpcionSelect {
  valor: string;
  etiqueta: string;
}

/** Definición de cada campo de filtro disponible en una página. */
export type CampoFiltro =
  | { tipo: 'buscador'; clave: string; etiqueta: string; placeholder?: string; opciones: OpcionBuscador[] }
  | { tipo: 'select'; clave: string; etiqueta: string; opciones: OpcionSelect[] }
  | { tipo: 'fecha'; clave: string; etiqueta: string };

interface Props {
  campos: CampoFiltro[];
  /** Valores aplicados actualmente (los controla el padre). */
  valores: Record<string, ValorFiltro>;
  /** Se llama con los valores del borrador cuando el usuario aplica (o quita un chip). */
  onAplicar: (valores: Record<string, ValorFiltro>) => void;
}

const estiloControl =
  'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 ' +
  'focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20';

function contarActivos(valores: Record<string, ValorFiltro>): number {
  return Object.values(valores).filter((v) => v !== null && v !== '').length;
}

/** Texto legible del valor actual de un campo (para chips y resumen). */
function etiquetaValor(campo: CampoFiltro, valores: Record<string, ValorFiltro>): string | null {
  const v = valores[campo.clave];
  if (v === null || v === undefined || v === '') return null;
  if (campo.tipo === 'buscador') return campo.opciones.find((o) => o.id === v)?.etiqueta ?? null;
  if (campo.tipo === 'select') return campo.opciones.find((o) => o.valor === v)?.etiqueta ?? String(v);
  return String(v);
}

/**
 * Botón "Filtrar" que abre un panel con categorías expandibles (patrón
 * "Aplicar" con borrador local). Junto al botón muestra los filtros activos
 * como chips removibles con ✕ (sin reabrir el panel).
 */
export default function FiltroMaestro({ campos, valores, onAplicar }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState<Record<string, ValorFiltro>>(valores);
  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (abierto) setBorrador(valores);
    // Intencional: solo al alternar `abierto`, no en cada cambio de `valores`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    function alClicFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener('mousedown', alClicFuera);
    return () => document.removeEventListener('mousedown', alClicFuera);
  }, [abierto]);

  const activos = contarActivos(valores);
  const hayEnBorrador = contarActivos(borrador) > 0;

  const chips = campos
    .map((c) => ({ clave: c.clave, etiqueta: c.etiqueta, valor: etiquetaValor(c, valores) }))
    .filter((c): c is { clave: string; etiqueta: string; valor: string } => c.valor != null);

  function fijar(clave: string, valor: ValorFiltro) {
    setBorrador((prev) => ({ ...prev, [clave]: valor }));
  }

  function alternarExpandido(clave: string) {
    setExpandidos((prev) => {
      const s = new Set(prev);
      if (s.has(clave)) s.delete(clave);
      else s.add(clave);
      return s;
    });
  }

  function borrarTodo() {
    const vacio: Record<string, ValorFiltro> = {};
    for (const c of campos) vacio[c.clave] = null;
    setBorrador(vacio);
  }

  function aplicar() {
    onAplicar(borrador);
    setAbierto(false);
  }

  function quitarChip(clave: string) {
    onAplicar({ ...valores, [clave]: null });
  }

  return (
    <div ref={contenedorRef} className="flex flex-wrap items-center gap-2">
      <div className="relative">
        <button
          type="button"
          onClick={() => setAbierto((a) => !a)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-3.5 w-3.5 text-slate-400"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M2.628 3.5A1.5 1.5 0 014 2.75h12a1.5 1.5 0 011.372 2.106l-.005.011-4.867 8.06V17a.75.75 0 01-1.08.674l-3-1.5A.75.75 0 018 15.5v-2.573L3.133 4.867A1.5 1.5 0 012.628 3.5z"
              clipRule="evenodd"
            />
          </svg>
          Filtrar{activos > 0 ? ` (${activos})` : ''}
        </button>

        {abierto && (
          <div className="absolute left-0 z-30 mt-2 w-72 rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="border-b border-slate-200 px-3 py-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Filtros
              </span>
            </div>

            <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
              {campos.map((campo) => {
                const expandido = expandidos.has(campo.clave);
                const resumen = etiquetaValor(campo, borrador) ?? 'Cualquiera';
                return (
                  <div key={campo.clave} className="px-3">
                    <button
                      type="button"
                      onClick={() => alternarExpandido(campo.clave)}
                      className="flex w-full items-center justify-between py-2.5 text-left"
                    >
                      <span className="text-sm font-medium text-slate-700">{campo.etiqueta}</span>
                      <span className="flex items-center gap-2">
                        <span className="max-w-[8rem] truncate text-xs text-slate-400">{resumen}</span>
                        <span
                          className={`text-xs text-slate-400 transition-transform ${expandido ? 'rotate-180' : ''}`}
                        >
                          ▾
                        </span>
                      </span>
                    </button>

                    {expandido && (
                      <div className="pb-3">
                        {campo.tipo === 'buscador' && (
                          <ComboboxBuscador
                            opciones={campo.opciones}
                            valor={typeof borrador[campo.clave] === 'number' ? (borrador[campo.clave] as number) : null}
                            onCambio={(id) => fijar(campo.clave, id)}
                            placeholder={campo.placeholder}
                          />
                        )}
                        {campo.tipo === 'select' && (
                          <select
                            className={estiloControl}
                            value={(borrador[campo.clave] as string | null) ?? ''}
                            onChange={(e) => fijar(campo.clave, e.target.value || null)}
                          >
                            <option value="">Cualquiera</option>
                            {campo.opciones.map((o) => (
                              <option key={o.valor} value={o.valor}>
                                {o.etiqueta}
                              </option>
                            ))}
                          </select>
                        )}
                        {campo.tipo === 'fecha' && (
                          <input
                            type="date"
                            className={estiloControl}
                            value={(borrador[campo.clave] as string | null) ?? ''}
                            onChange={(e) => fijar(campo.clave, e.target.value || null)}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2.5">
              {hayEnBorrador ? (
                <button
                  type="button"
                  onClick={borrarTodo}
                  className="text-xs font-medium text-slate-500 transition hover:text-rose-600"
                >
                  Borrar todo
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={aplicar}
                className="rounded-md bg-teal-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-teal-700"
              >
                Aplicar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Chips de filtros activos, removibles con ✕. */}
      {chips.map((chip) => (
        <span
          key={chip.clave}
          className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-inset ring-teal-600/20"
        >
          <span className="text-teal-700/60">{chip.etiqueta}:</span>
          {chip.valor}
          <button
            type="button"
            onClick={() => quitarChip(chip.clave)}
            aria-label={`Quitar filtro ${chip.etiqueta}`}
            className="ml-0.5 rounded text-teal-700/60 transition hover:text-teal-900 focus-visible:outline-none focus-visible:text-teal-900"
          >
            ✕
          </button>
        </span>
      ))}
    </div>
  );
}

import { useMemo, useState } from 'react';

export interface OpcionCheckbox {
  id: number;
  etiqueta: string;
}

interface Props {
  opciones: OpcionCheckbox[];
  /** Ids marcados (selección múltiple). */
  seleccion: number[];
  onCambio: (ids: number[]) => void;
  placeholder?: string;
}

/**
 * Input de filtro de texto + lista scrollable de checkboxes (selección
 * múltiple). Genérico y reutilizable (supervisores, sedes, …). Distinto del
 * ComboboxBuscador (que es selección única desplegable): aquí la lista es
 * persistente y se marcan varios, por eso es un componente aparte.
 */
export default function ListaCheckboxBuscable({ opciones, seleccion, onCambio, placeholder = 'Buscar…' }: Props) {
  const [texto, setTexto] = useState('');

  const filtradas = useMemo(() => {
    const q = texto.trim().toLowerCase();
    return q ? opciones.filter((o) => o.etiqueta.toLowerCase().includes(q)) : opciones;
  }, [opciones, texto]);

  const marcadas = new Set(seleccion);

  function alternar(id: number) {
    if (marcadas.has(id)) onCambio(seleccion.filter((x) => x !== id));
    else onCambio([...seleccion, id]);
  }

  return (
    <div>
      <input
        type="text"
        value={texto}
        placeholder={placeholder}
        onChange={(e) => setTexto(e.target.value)}
        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
      />
      <ul className="mt-2 max-h-52 space-y-0.5 overflow-y-auto pr-1">
        {filtradas.length === 0 ? (
          <li className="px-1.5 py-2 text-xs text-slate-400">Sin resultados</li>
        ) : (
          filtradas.map((o) => (
            <li key={o.id}>
              <label className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={marcadas.has(o.id)}
                  onChange={() => alternar(o.id)}
                  className="h-4 w-4 shrink-0 rounded border-slate-300 text-teal-600 focus:ring-teal-500/40"
                />
                <span className="truncate">{o.etiqueta}</span>
              </label>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

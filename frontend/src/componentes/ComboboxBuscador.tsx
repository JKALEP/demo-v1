import { useEffect, useRef, useState } from 'react';

export interface OpcionBuscador {
  id: number;
  etiqueta: string;
}

interface Props {
  opciones: OpcionBuscador[];
  valor: number | null;
  onCambio: (id: number | null) => void;
  placeholder?: string;
}

/**
 * Combobox con autocomplete: escribe para filtrar, clic o Enter para elegir,
 * ✕ para limpiar. Genérico (recibe { id, etiqueta }), reutilizable en cualquier
 * filtro (supervisor, sede, …). Mantiene la paleta slate/teal de la app.
 */
export default function ComboboxBuscador({ opciones, valor, onCambio, placeholder = 'Buscar…' }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [indiceActivo, setIndiceActivo] = useState(0);
  const contenedorRef = useRef<HTMLDivElement>(null);

  const opcionSeleccionada = opciones.find((o) => o.id === valor) ?? null;

  // Cerrar al hacer clic fuera del componente.
  useEffect(() => {
    if (!abierto) return;
    function alClicFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
        setTexto('');
      }
    }
    document.addEventListener('mousedown', alClicFuera);
    return () => document.removeEventListener('mousedown', alClicFuera);
  }, [abierto]);

  const filtradas =
    abierto && texto.trim()
      ? opciones.filter((o) => o.etiqueta.toLowerCase().includes(texto.trim().toLowerCase()))
      : opciones;

  function seleccionar(o: OpcionBuscador) {
    onCambio(o.id);
    setAbierto(false);
    setTexto('');
  }

  function limpiar() {
    onCambio(null);
    setTexto('');
  }

  function alTeclado(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAbierto(true);
      setIndiceActivo((i) => Math.min(i + 1, filtradas.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndiceActivo((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (abierto && filtradas[indiceActivo]) seleccionar(filtradas[indiceActivo]);
    } else if (e.key === 'Escape') {
      setAbierto(false);
      setTexto('');
    }
  }

  const valorInput = abierto ? texto : opcionSeleccionada?.etiqueta ?? '';

  return (
    <div ref={contenedorRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={valorInput}
          placeholder={placeholder}
          onFocus={() => setAbierto(true)}
          onChange={(e) => {
            setTexto(e.target.value);
            setAbierto(true);
            setIndiceActivo(0);
          }}
          onKeyDown={alTeclado}
          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 pr-8 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
        />
        {opcionSeleccionada && !abierto && (
          <button
            type="button"
            onClick={limpiar}
            aria-label="Limpiar selección"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:text-slate-600"
          >
            ✕
          </button>
        )}
      </div>

      {abierto && (
        <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg">
          {filtradas.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-400">Sin resultados</li>
          ) : (
            filtradas.map((o, i) => (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => seleccionar(o)}
                  onMouseEnter={() => setIndiceActivo(i)}
                  className={`block w-full px-2.5 py-1.5 text-left text-sm transition ${
                    i === indiceActivo ? 'bg-teal-50 text-teal-800' : 'text-slate-700'
                  } ${o.id === valor ? 'font-semibold' : ''}`}
                >
                  {o.etiqueta}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

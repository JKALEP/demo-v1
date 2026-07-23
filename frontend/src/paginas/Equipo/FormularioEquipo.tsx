import { useEffect, useState, type FormEvent } from 'react';
import { esErrorApi } from '../../api/cliente';

interface Props {
  abierto: boolean;
  titulo: string;
  etiquetaCampo: string;
  valorInicial: string;
  /** Guarda el nombre; debe lanzar si falla (el modal muestra el error). */
  onGuardar: (nombre: string) => Promise<void>;
  onCerrar: () => void;
}

/**
 * Modal simple de un solo campo (nombre), para crear/editar supervisores y
 * sedes. Reutiliza el patrón de overlay de FormularioAsignacion.
 */
export default function FormularioEquipo({
  abierto,
  titulo,
  etiquetaCampo,
  valorInicial,
  onGuardar,
  onCerrar,
}: Props) {
  const [nombre, setNombre] = useState(valorInicial);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  useEffect(() => {
    if (abierto) {
      setNombre(valorInicial);
      setMensajeError(null);
    }
  }, [abierto, valorInicial]);

  if (!abierto) return null;

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (!limpio) return;

    setGuardando(true);
    setMensajeError(null);
    try {
      await onGuardar(limpio);
      onCerrar();
    } catch (err) {
      setMensajeError(esErrorApi(err) ? err.mensaje : 'Ocurrió un error al guardar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm"
      onClick={onCerrar}
    >
      <form
        className="my-8 w-full max-w-md rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={guardar}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-800">{titulo}</h2>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-5">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">{etiquetaCampo}</span>
            <input
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </label>
          {mensajeError && (
            <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {mensajeError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando || !nombre.trim()}
            className="rounded-md bg-teal-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}

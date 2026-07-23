export interface FilaEquipo {
  id: number;
  nombre: string;
  activo: boolean;
}

interface Props {
  filas: FilaEquipo[];
  onEditar: (fila: FilaEquipo) => void;
  onCambiarEstado: (fila: FilaEquipo, activo: boolean) => void;
  /** Id en proceso de cambio de estado (deshabilita su botón). */
  procesandoId: number | null;
  /** Si se pasa, el nombre es clicable (p. ej. abre el calendario). */
  onNombreClic?: (fila: FilaEquipo) => void;
  textoVacio: string;
}

export default function TablaEquipo({
  filas,
  onEditar,
  onCambiarEstado,
  procesandoId,
  onNombreClic,
  textoVacio,
}: Props) {
  if (filas.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm text-slate-500">{textoVacio}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr className="text-left text-[11px] font-medium uppercase tracking-wide text-slate-400">
            <th className="px-3 py-2">Nombre</th>
            <th className="px-3 py-2">Estado</th>
            <th className="px-3 py-2 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((f) => (
            <tr key={f.id} className="hover:bg-slate-50/70">
              <td className="px-3 py-2 font-medium text-slate-800">
                {onNombreClic ? (
                  <button
                    type="button"
                    onClick={() => onNombreClic(f)}
                    title={`Ver calendario de ${f.nombre}`}
                    className="text-slate-800 transition hover:text-teal-700 focus-visible:outline-none focus-visible:text-teal-700"
                  >
                    {f.nombre}
                  </button>
                ) : (
                  f.nombre
                )}
              </td>
              <td className="px-3 py-2">
                {f.activo ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                    Activo
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-inset ring-slate-500/20">
                    Inactivo
                  </span>
                )}
              </td>
              <td className="px-3 py-2">
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => onEditar(f)}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-teal-700 transition hover:bg-teal-50"
                  >
                    Editar
                  </button>
                  {f.activo ? (
                    <button
                      onClick={() => onCambiarEstado(f, false)}
                      disabled={procesandoId === f.id}
                      className="rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      {procesandoId === f.id ? 'Guardando…' : 'Desactivar'}
                    </button>
                  ) : (
                    <button
                      onClick={() => onCambiarEstado(f, true)}
                      disabled={procesandoId === f.id}
                      className="rounded-md px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                    >
                      {procesandoId === f.id ? 'Guardando…' : 'Reactivar'}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

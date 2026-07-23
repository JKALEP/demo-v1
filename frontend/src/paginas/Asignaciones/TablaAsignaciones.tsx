import type { Asignacion, TipoMantenimiento, Modalidad } from '../../tipos';
import { formatearFecha } from '../../utilidades/fechas';

interface Props {
  asignaciones: Asignacion[];
  onEditar: (asignacion: Asignacion) => void;
  onEliminar: (asignacion: Asignacion) => void;
  /** Id de la asignación que se está eliminando (para deshabilitar su botón). */
  eliminandoId: number | null;
}

// Estilos de las etiquetas (badges) según el valor, con buen contraste.
const estiloTipo: Record<TipoMantenimiento, string> = {
  PREVENTIVO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CORRECTIVO: 'bg-amber-50 text-amber-700 ring-amber-600/20',
};

const estiloModalidad: Record<Modalidad, string> = {
  CONTRATO: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  POST_VENTA: 'bg-teal-50 text-teal-700 ring-teal-600/20',
};

const etiquetaModalidad: Record<Modalidad, string> = {
  CONTRATO: 'Contrato',
  POST_VENTA: 'Post-venta',
};

function Badge({ texto, clase }: { texto: string; clase: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${clase}`}
    >
      {texto}
    </span>
  );
}

export default function TablaAsignaciones({
  asignaciones,
  onEditar,
  onEliminar,
  eliminandoId,
}: Props) {
  if (asignaciones.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm text-slate-500">
          Aún no hay asignaciones registradas.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr className="text-left text-[11px] font-medium uppercase tracking-wide text-slate-400">
            <th className="px-3 py-2">Supervisor</th>
            <th className="px-3 py-2">Sede</th>
            <th className="px-3 py-2">Tipo</th>
            <th className="px-3 py-2">Modalidad</th>
            <th className="px-3 py-2">Inicio</th>
            <th className="px-3 py-2">Fin</th>
            <th className="px-3 py-2 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {asignaciones.map((a) => (
            <tr key={a.id} className="hover:bg-slate-50/70">
              <td className="px-3 py-2 font-medium text-slate-800">
                <div className="flex items-center gap-2">
                  {a.supervisor.nombreCompleto}
                  {a.forzado && (
                    <span
                      title="Asignación guardada a pesar de un choque de agenda"
                      className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20"
                    >
                      Forzada
                    </span>
                  )}
                </div>
              </td>
              <td className="px-3 py-2 text-slate-700">{a.sede.nombre}</td>
              <td className="px-3 py-2">
                <Badge texto={a.tipoMantenimiento} clase={estiloTipo[a.tipoMantenimiento]} />
              </td>
              <td className="px-3 py-2">
                <Badge
                  texto={etiquetaModalidad[a.modalidad]}
                  clase={estiloModalidad[a.modalidad]}
                />
              </td>
              <td className="px-3 py-2 text-slate-700">{formatearFecha(a.fechaInicio)}</td>
              <td className="px-3 py-2 text-slate-700">{formatearFecha(a.fechaFin)}</td>
              <td className="px-3 py-2">
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => onEditar(a)}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-teal-700 transition hover:bg-teal-50"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => onEliminar(a)}
                    disabled={eliminandoId === a.id}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    {eliminandoId === a.id ? 'Eliminando…' : 'Eliminar'}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

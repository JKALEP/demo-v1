import type { FilaProyeccionFacturacion, TipoMantenimiento, Modalidad } from '../../tipos';
import { formatearFecha, formatearMesCorto } from '../../utilidades/fechas';
import { formatearSoles } from '../../utilidades/moneda';
import { etiquetaModalidad } from '../../utilidades/etiquetas';
import { colorDeSede } from '../../utilidades/colores';

interface Props {
  filas: FilaProyeccionFacturacion[];
}

// Mismos estilos de badge que la tabla de Asignaciones, para consistencia visual.
const estiloTipo: Record<TipoMantenimiento, string> = {
  PREVENTIVO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CORRECTIVO: 'bg-amber-50 text-amber-700 ring-amber-600/20',
};

const estiloModalidad: Record<Modalidad, string> = {
  CONTRATO: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  POST_VENTA: 'bg-teal-50 text-teal-700 ring-teal-600/20',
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

export default function TablaProyeccion({ filas }: Props) {
  if (filas.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm text-slate-500">
          No hay servicios proyectados para facturar.
        </p>
      </div>
    );
  }

  const totalCosto = filas.reduce((acc, f) => acc + f.costoTotalManoObra, 0);

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr className="text-left text-[11px] font-medium uppercase tracking-wide text-slate-400">
            <th className="px-3 py-2">Sede</th>
            <th className="px-3 py-2">Supervisor</th>
            <th className="px-3 py-2">Tipo</th>
            <th className="px-3 py-2">Modalidad</th>
            <th className="px-3 py-2">Fin ejecución</th>
            <th className="px-3 py-2">Entrega informe</th>
            <th className="px-3 py-2">Conformidad</th>
            <th className="px-3 py-2">Fac. estimada</th>
            <th className="px-3 py-2 text-right">Días</th>
            <th className="px-3 py-2 text-right">Precio/día</th>
            <th className="px-3 py-2 text-right">Costo total</th>
            <th className="px-3 py-2">Mes fac.</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((f) => (
            <tr key={f.id} className="hover:bg-slate-50/70">
              <td className="px-3 py-2 text-slate-700">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-inset ring-black/10"
                    style={{ backgroundColor: colorDeSede(f.sede.id) }}
                  />
                  {f.sede.nombre}
                </div>
              </td>
              <td className="px-3 py-2 font-medium text-slate-800">
                {f.supervisor.nombreCompleto}
              </td>
              <td className="px-3 py-2">
                <Badge texto={f.tipoMantenimiento} clase={estiloTipo[f.tipoMantenimiento]} />
              </td>
              <td className="px-3 py-2">
                <Badge texto={etiquetaModalidad[f.modalidad]} clase={estiloModalidad[f.modalidad]} />
              </td>
              <td className="px-3 py-2 text-slate-700">{formatearFecha(f.fechaFinEjecucion)}</td>
              <td className="px-3 py-2 text-slate-700">{formatearFecha(f.fechaEntregaInforme)}</td>
              <td className="px-3 py-2 text-slate-700">{formatearFecha(f.fechaConformidadCliente)}</td>
              <td className="px-3 py-2 font-medium text-slate-800">
                {formatearFecha(f.fechaEstimadaFacturacion)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums text-slate-700">{f.diasEjecucion}</td>
              <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                {formatearSoles(f.precioDia)}
              </td>
              <td className="px-3 py-2 text-right font-semibold tabular-nums text-slate-800">
                {formatearSoles(f.costoTotalManoObra)}
              </td>
              <td className="px-3 py-2 text-slate-600">{formatearMesCorto(f.mesFacturacion)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t-2 border-slate-200 bg-slate-50">
          <tr className="text-sm font-semibold text-slate-800">
            <td className="px-3 py-2" colSpan={10}>
              Total a facturar ({filas.length} servicios)
            </td>
            <td className="px-3 py-2 text-right tabular-nums">{formatearSoles(totalCosto)}</td>
            <td className="px-3 py-2" />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

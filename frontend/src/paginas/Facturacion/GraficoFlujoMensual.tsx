import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { FilaFlujoMensual } from '../../tipos';
import { formatearMesCorto } from '../../utilidades/fechas';
import { formatearSoles } from '../../utilidades/moneda';

interface Props {
  datos: FilaFlujoMensual[];
}

// Serie única (costo de mano de obra por mes): un solo hue, sin leyenda —el
// título ya la nombra— y el nº de servicios va en el tooltip, no en un 2º eje.
const COLOR_BARRA = '#0d9488'; // teal-600, el acento de la app
const COLOR_GRILLA = '#e2e8f0'; // slate-200
const COLOR_EJE = '#64748b'; // slate-500

/** Tooltip por barra: mes, monto a facturar y nº de servicios. */
function TooltipFlujo({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: FilaFlujoMensual }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const fila = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-800">{formatearMesCorto(fila.mes)}</p>
      <p className="mt-1 text-slate-600">
        A facturar: <span className="font-medium text-slate-800">{formatearSoles(fila.costoManoObraTotal)}</span>
      </p>
      <p className="text-slate-600">
        Servicios: <span className="font-medium text-slate-800">{fila.numServiciosAFacturar}</span>
      </p>
    </div>
  );
}

export default function GraficoFlujoMensual({ datos }: Props) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-900">Flujo mensual de facturación</h2>
      <p className="mb-4 mt-0.5 text-xs text-slate-400">
        Monto estimado de mano de obra a facturar por mes (próximos 12 meses).
      </p>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} margin={{ top: 8, right: 8, bottom: 4, left: 8 }}>
            <CartesianGrid vertical={false} stroke={COLOR_GRILLA} />
            <XAxis
              dataKey="mes"
              tickFormatter={formatearMesCorto}
              tick={{ fontSize: 12, fill: COLOR_EJE }}
              tickLine={false}
              axisLine={{ stroke: COLOR_GRILLA }}
            />
            <YAxis
              tickFormatter={(v: number) => `S/ ${v.toLocaleString('es-PE')}`}
              tick={{ fontSize: 12, fill: COLOR_EJE }}
              tickLine={false}
              axisLine={false}
              width={80}
            />
            <Tooltip
              content={<TooltipFlujo />}
              cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
            />
            <Bar dataKey="costoManoObraTotal" fill={COLOR_BARRA} radius={[4, 4, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface Props {
  columnas: number;
  filas?: number;
}

/** Placeholder pulsante con la forma de una tabla, para el estado de carga. */
export default function SkeletonTabla({ columnas, filas = 5 }: Props) {
  const cols = Array.from({ length: columnas });
  const rows = Array.from({ length: filas });

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="animate-pulse" aria-hidden="true">
        {/* Encabezado */}
        <div className="flex gap-4 border-b border-slate-200 bg-slate-50 px-3 py-2.5">
          {cols.map((_, i) => (
            <div key={i} className="h-2.5 flex-1 rounded bg-slate-200" />
          ))}
        </div>
        {/* Filas */}
        {rows.map((_, r) => (
          <div key={r} className="flex gap-4 border-b border-slate-100 px-3 py-2.5 last:border-b-0">
            {cols.map((_, c) => (
              <div key={c} className="h-2.5 flex-1 rounded bg-slate-100" />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">Cargando…</span>
    </div>
  );
}

interface Props {
  /** Mes en formato "YYYY-MM". */
  mes: string;
  onCambio: (mes: string) => void;
}

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** "YYYY-MM" desplazado `delta` meses. */
function desplazar(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Selector de mes accesible y consistente entre navegadores: dos <select>
 * nativos (mes + año) más flechas ◀ ▶. Reemplaza a <input type="month">.
 */
export default function SelectorMes({ mes, onCambio }: Props) {
  const [anioStr, mesStr] = mes.split('-');
  const anio = Number(anioStr);
  const mesNum = Number(mesStr);

  // Rango de años: actual ±3, ampliado si el mes seleccionado cae fuera.
  const anioActual = new Date().getFullYear();
  const desde = Math.min(anioActual - 2, anio);
  const hasta = Math.max(anioActual + 3, anio);
  const anios: number[] = [];
  for (let y = desde; y <= hasta; y++) anios.push(y);

  const claseSelect =
    'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 ' +
    'focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20';
  const claseFlecha =
    'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-500 transition ' +
    'hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40';

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Mes anterior"
        onClick={() => onCambio(desplazar(mes, -1))}
        className={claseFlecha}
      >
        ◀
      </button>
      <select
        aria-label="Mes"
        value={mesNum}
        onChange={(e) => onCambio(`${anio}-${String(Number(e.target.value)).padStart(2, '0')}`)}
        className={claseSelect}
      >
        {MESES.map((nombre, i) => (
          <option key={i} value={i + 1}>
            {nombre}
          </option>
        ))}
      </select>
      <select
        aria-label="Año"
        value={anio}
        onChange={(e) => onCambio(`${Number(e.target.value)}-${mesStr}`)}
        className={claseSelect}
      >
        {anios.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <button
        type="button"
        aria-label="Mes siguiente"
        onClick={() => onCambio(desplazar(mes, 1))}
        className={claseFlecha}
      >
        ▶
      </button>
    </div>
  );
}

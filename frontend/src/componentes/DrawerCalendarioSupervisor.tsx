import { useEffect, useState } from 'react';
import type { CalendarioSupervisor, DiaCalendario, TipoMantenimiento } from '../tipos';
import { obtenerCalendarioSupervisor, esErrorApi } from '../api/cliente';
import { etiquetaTipoMantenimiento } from '../utilidades/etiquetas';
import LoadingSpinner from './LoadingSpinner';
import SelectorMes from './SelectorMes';

export interface SupervisorRef {
  id: number;
  nombre: string;
}

interface Props {
  supervisor: SupervisorRef | null;
  onCerrar: () => void;
}

function mesActual(): string {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
}

/** Cuadrícula mensual: 7 columnas (L–D), semanas como filas. */
function CalendarioMensual({ mes, dias }: { mes: string; dias: DiaCalendario[] }) {
  const porFecha = new Map(dias.map((d) => [d.fecha, d]));
  const [anio, m] = mes.split('-').map(Number);
  const totalDias = new Date(Date.UTC(anio, m, 0)).getUTCDate();
  // Índice del primer día con lunes = 0.
  const primerDiaSemana = (new Date(Date.UTC(anio, m - 1, 1)).getUTCDay() + 6) % 7;

  const celdas: (DiaCalendario | null)[] = [];
  for (let i = 0; i < primerDiaSemana; i++) celdas.push(null);
  for (let dia = 1; dia <= totalDias; dia++) {
    const fecha = `${mes}-${String(dia).padStart(2, '0')}`;
    celdas.push(porFecha.get(fecha) ?? { fecha, ocupado: false });
  }
  while (celdas.length % 7 !== 0) celdas.push(null);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-400">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((c, i) => (
          <div key={i}>{c}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {celdas.map((c, i) => {
          if (!c) return <div key={i} className="aspect-square" />;
          const dia = Number(c.fecha.slice(8, 10));
          if (c.ocupado) {
            const tipo = c.tipoMantenimiento
              ? etiquetaTipoMantenimiento[c.tipoMantenimiento as TipoMantenimiento]
              : '';
            const titulo = c.sede ? `${c.sede}${tipo ? ` — ${tipo}` : ''}` : undefined;
            return (
              <div
                key={i}
                title={titulo}
                className="flex aspect-square items-center justify-center rounded-md bg-teal-500 text-xs font-medium text-white"
              >
                {dia}
              </div>
            );
          }
          return (
            <div
              key={i}
              className="flex aspect-square items-center justify-center rounded-md border border-slate-100 text-xs text-slate-500"
            >
              {dia}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <span className="inline-block h-3 w-3 rounded-sm bg-teal-500" />
        Día ocupado (pasa el mouse para ver la sede)
      </div>
    </div>
  );
}

/**
 * Panel lateral deslizante con el calendario mensual de un supervisor. Se abre
 * sobre la página actual (no navega). En md+ es un panel de 400px a la derecha;
 * en pantallas angostas ocupa toda la pantalla. Cierra con ✕, backdrop o Esc.
 */
export default function DrawerCalendarioSupervisor({ supervisor, onCerrar }: Props) {
  const [mes, setMes] = useState(mesActual);
  const [calendario, setCalendario] = useState<CalendarioSupervisor | null>(null);
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const supervisorId = supervisor?.id;

  // Cerrar con Escape.
  useEffect(() => {
    if (!supervisor) return;
    function alTecla(e: KeyboardEvent) {
      if (e.key === 'Escape') onCerrar();
    }
    document.addEventListener('keydown', alTecla);
    return () => document.removeEventListener('keydown', alTecla);
  }, [supervisor, onCerrar]);

  // Animación de entrada (translate) al montar.
  useEffect(() => {
    if (!supervisor) {
      setVisible(false);
      return;
    }
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, [supervisor]);

  // Al abrir un supervisor distinto, volver al mes actual.
  useEffect(() => {
    if (supervisorId != null) setMes(mesActual());
  }, [supervisorId]);

  // Cargar el calendario del mes visible.
  useEffect(() => {
    if (supervisorId == null) return;
    let cancelado = false;
    setCargando(true);
    setMensajeError(null);
    obtenerCalendarioSupervisor(supervisorId, mes)
      .then((d) => {
        if (!cancelado) setCalendario(d);
      })
      .catch((e) => {
        if (!cancelado) setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar el calendario.');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [supervisorId, mes]);

  if (!supervisor) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop: clic fuera para cerrar. */}
      <div className="absolute inset-0 bg-slate-900/40" onClick={onCerrar} aria-hidden="true" />

      {/* Panel: fullscreen en móvil, 400px lateral en md+. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Calendario de ${supervisor.nombre}`}
        className={`absolute inset-y-0 right-0 flex h-full w-full flex-col bg-white shadow-xl transition-transform duration-300 motion-reduce:transition-none md:w-[400px] ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-800">{supervisor.nombre}</h2>
            <p className="text-xs text-slate-400">Calendario mensual</p>
          </div>
          <button
            onClick={onCerrar}
            aria-label="Cerrar"
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40"
          >
            ✕
          </button>
        </div>

        <div className="border-b border-slate-200 px-5 py-3">
          <SelectorMes mes={mes} onCambio={setMes} />
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {mensajeError && (
            <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {mensajeError}
            </div>
          )}
          {cargando ? (
            <LoadingSpinner fullPage texto="Cargando calendario…" />
          ) : calendario ? (
            <CalendarioMensual mes={mes} dias={calendario.dias} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

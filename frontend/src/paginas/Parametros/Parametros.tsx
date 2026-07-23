import { useEffect, useState, type FormEvent } from 'react';
import type { ActualizarParametrosDto } from '../../tipos';
import { obtenerParametros, actualizarParametros, esErrorApi } from '../../api/cliente';
import LoadingSpinner from '../../componentes/LoadingSpinner';

interface FormState {
  precioDiaSupervisor: string;
  diasElaboracionInforme: string;
  diasEsperaConformidad: string;
  diasContabilidadFacturar: string;
}

const VACIO: FormState = {
  precioDiaSupervisor: '',
  diasElaboracionInforme: '',
  diasEsperaConformidad: '',
  diasContabilidadFacturar: '',
};

function Campo({
  etiqueta,
  descripcion,
  valor,
  onCambio,
  prefijo,
  sufijo,
  paso,
}: {
  etiqueta: string;
  descripcion: string;
  valor: string;
  onCambio: (v: string) => void;
  prefijo?: string;
  sufijo?: string;
  paso: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-800">{etiqueta}</p>
        <p className="mt-0.5 text-xs text-slate-400">{descripcion}</p>
      </div>
      <div className="flex w-40 shrink-0 items-center rounded-md border border-slate-300 bg-white focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/20">
        {prefijo && <span className="pl-2.5 text-sm text-slate-400">{prefijo}</span>}
        <input
          type="number"
          min={0}
          step={paso}
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          className="w-full rounded-md bg-transparent px-2.5 py-1.5 text-right text-sm text-slate-900 focus:outline-none"
        />
        {sufijo && <span className="pr-2.5 text-sm text-slate-400">{sufijo}</span>}
      </div>
    </div>
  );
}

export default function Parametros() {
  const [form, setForm] = useState<FormState>(VACIO);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    obtenerParametros()
      .then((p) => {
        if (cancelado) return;
        setForm({
          precioDiaSupervisor: String(p.precioDiaSupervisor),
          diasElaboracionInforme: String(p.diasElaboracionInforme),
          diasEsperaConformidad: String(p.diasEsperaConformidad),
          diasContabilidadFacturar: String(p.diasContabilidadFacturar),
        });
      })
      .catch((e) => {
        if (!cancelado) setMensajeError(esErrorApi(e) ? e.mensaje : 'Error al cargar los parámetros.');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  function fijar(campo: keyof FormState, valor: string) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setExito(false);
  }

  const invalido = Object.values(form).some(
    (v) => v === '' || Number.isNaN(Number(v)) || Number(v) < 0,
  );

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (invalido) return;

    setGuardando(true);
    setMensajeError(null);
    setExito(false);

    const cuerpo: ActualizarParametrosDto = {
      precioDiaSupervisor: Number(form.precioDiaSupervisor),
      diasElaboracionInforme: Number(form.diasElaboracionInforme),
      diasEsperaConformidad: Number(form.diasEsperaConformidad),
      diasContabilidadFacturar: Number(form.diasContabilidadFacturar),
    };

    try {
      const p = await actualizarParametros(cuerpo);
      setForm({
        precioDiaSupervisor: String(p.precioDiaSupervisor),
        diasElaboracionInforme: String(p.diasElaboracionInforme),
        diasEsperaConformidad: String(p.diasEsperaConformidad),
        diasContabilidadFacturar: String(p.diasContabilidadFacturar),
      });
      setExito(true);
      window.setTimeout(() => setExito(false), 3000);
    } catch (err) {
      setMensajeError(esErrorApi(err) ? err.mensaje : 'Error al guardar los parámetros.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="px-5 py-4">
      <h1 className="mb-4 text-base font-semibold text-slate-900">Parámetros</h1>

      {cargando ? (
        <LoadingSpinner fullPage texto="Cargando parámetros…" />
      ) : (
        <div className="grid gap-8 md:grid-cols-[260px_1fr]">
          <div>
            <h2 className="text-sm font-medium text-slate-800">Configuración del sistema</h2>
            <p className="mt-1 text-xs text-slate-400">
              Estos valores alimentan el cálculo de facturación y las fechas estimadas de cada
              servicio. Un cambio aplica a las proyecciones futuras.
            </p>
          </div>

          <form onSubmit={guardar} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            {(mensajeError || exito) && (
              <div className="border-b border-slate-100 px-4 py-3">
                {mensajeError && (
                  <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {mensajeError}
                  </p>
                )}
                {exito && (
                  <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                    Parámetros guardados correctamente.
                  </p>
                )}
              </div>
            )}

            <Campo
              etiqueta="Precio por día de supervisor"
              descripcion="Tarifa por día de consignación asignado."
              valor={form.precioDiaSupervisor}
              onCambio={(v) => fijar('precioDiaSupervisor', v)}
              prefijo="S/"
              paso="0.01"
            />
            <Campo
              etiqueta="Días de elaboración de informe"
              descripcion="Tras terminar la ejecución del servicio."
              valor={form.diasElaboracionInforme}
              onCambio={(v) => fijar('diasElaboracionInforme', v)}
              sufijo="días"
              paso="1"
            />
            <Campo
              etiqueta="Días de espera de conformidad"
              descripcion="Espera de la conformidad del cliente."
              valor={form.diasEsperaConformidad}
              onCambio={(v) => fijar('diasEsperaConformidad', v)}
              sufijo="días"
              paso="1"
            />
            <Campo
              etiqueta="Días de contabilidad para facturar"
              descripcion="Lo que tarda contabilidad en emitir la factura."
              valor={form.diasContabilidadFacturar}
              onCambio={(v) => fijar('diasContabilidadFacturar', v)}
              sufijo="días"
              paso="1"
            />

            <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-4 py-3">
              <button
                type="submit"
                disabled={guardando || invalido}
                className="rounded-md bg-teal-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {guardando ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { validarContrasena, guardarContrasena, esErrorApi } from '../api/cliente';

interface Props {
  onIngresado: () => void;
}

/** Barrera de acceso: pide la contraseña compartida antes de mostrar la app. */
export default function PantallaContrasena({ onIngresado }: Props) {
  const [password, setPassword] = useState('');
  const [validando, setValidando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  async function ingresar(e: FormEvent) {
    e.preventDefault();
    if (!password) return;

    setValidando(true);
    setMensajeError(null);
    try {
      const ok = await validarContrasena(password);
      if (ok) {
        guardarContrasena(password);
        onIngresado();
      } else {
        setMensajeError('Contraseña incorrecta.');
      }
    } catch (err) {
      setMensajeError(esErrorApi(err) ? err.mensaje : 'No se pudo validar la contraseña.');
    } finally {
      setValidando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form
        onSubmit={ingresar}
        className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-5 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-600 text-sm font-bold text-white">
            HVC
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">HVC Supervisores</p>
            <p className="text-[11px] text-slate-400">Programación técnica</p>
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Contraseña</span>
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </label>

        {mensajeError && (
          <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {mensajeError}
          </p>
        )}

        <button
          type="submit"
          disabled={validando || !password}
          className="mt-4 w-full rounded-md bg-teal-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {validando ? 'Validando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
}

import { createContext, useContext, useState, type ReactNode } from 'react';
import DrawerCalendarioSupervisor, { type SupervisorRef } from './DrawerCalendarioSupervisor';

interface Contexto {
  /** Abre el drawer del calendario para un supervisor. */
  abrir: (supervisor: SupervisorRef) => void;
  cerrar: () => void;
}

const CalendarioContexto = createContext<Contexto | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useCalendario(): Contexto {
  const ctx = useContext(CalendarioContexto);
  if (!ctx) throw new Error('useCalendario debe usarse dentro de <CalendarioProvider>');
  return ctx;
}

/**
 * Provee el drawer del calendario a toda la app: cualquier pantalla llama
 * `abrir({ id, nombre })` para mostrarlo encima, sin navegar de página.
 */
export function CalendarioProvider({ children }: { children: ReactNode }) {
  const [supervisor, setSupervisor] = useState<SupervisorRef | null>(null);

  return (
    <CalendarioContexto.Provider
      value={{ abrir: setSupervisor, cerrar: () => setSupervisor(null) }}
    >
      {children}
      <DrawerCalendarioSupervisor supervisor={supervisor} onCerrar={() => setSupervisor(null)} />
    </CalendarioContexto.Provider>
  );
}

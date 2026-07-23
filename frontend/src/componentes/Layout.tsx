import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { CalendarioProvider } from './CalendarioContexto';

// Estructura raíz: sidebar fijo a la izquierda + contenido de la ruta actual a
// la derecha. El CalendarioProvider expone el drawer del calendario a todas las
// páginas (se abre encima, sin navegar).
export default function Layout() {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      <Sidebar />
      <main className="flex-1">
        <CalendarioProvider>
          <Outlet />
        </CalendarioProvider>
      </main>
    </div>
  );
}

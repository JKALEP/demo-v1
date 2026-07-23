import { NavLink } from 'react-router-dom';

// Enlaces del menú principal. El calendario de supervisor NO va aquí:
// se abre como drawer desde otras pantallas (clic en un supervisor).
const enlaces = [
  // `end` para que "/" solo resalte en la raíz exacta, no en todas las rutas.
  { a: '/', texto: 'Asignaciones', end: true },
  { a: '/gantt', texto: 'Gantt', end: false },
  { a: '/facturacion', texto: 'Facturación', end: false },
  { a: '/equipo', texto: 'Equipo', end: false },
  { a: '/parametros', texto: 'Parámetros', end: false },
];

const anilloFoco =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50';

export default function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Marca del sistema: enlace a inicio, con target de clic amplio. */}
      <NavLink
        to="/"
        end
        aria-label="Ir a inicio"
        className={`flex items-center gap-2 border-b border-slate-200 px-4 py-3 transition hover:bg-slate-50 ${anilloFoco}`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-600 text-xs font-bold text-white">
          HVC
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-slate-900">HVC Supervisores</p>
          <p className="text-[11px] text-slate-400">Programación técnica</p>
        </div>
      </NavLink>

      {/* Navegación */}
      <nav className="flex flex-1 flex-col gap-0.5 p-2">
        {enlaces.map((enlace) => (
          <NavLink
            key={enlace.a}
            to={enlace.a}
            end={enlace.end}
            className={({ isActive }) =>
              `rounded-md px-3 py-1.5 text-sm font-medium transition ${anilloFoco} ${
                isActive
                  ? 'bg-teal-50 text-teal-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {enlace.texto}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { leerContrasena } from './api/cliente';
import PantallaContrasena from './componentes/PantallaContrasena';
import Layout from './componentes/Layout';
import Asignaciones from './paginas/Asignaciones/Asignaciones';
import Gantt from './paginas/Gantt/Gantt';
import Facturacion from './paginas/Facturacion/Facturacion';
import Equipo from './paginas/Equipo/Equipo';
import Parametros from './paginas/Parametros/Parametros';

export default function App() {
  // Autenticado si ya hay contraseña en sessionStorage (sobrevive al F5).
  const [autenticado, setAutenticado] = useState(() => Boolean(leerContrasena()));

  if (!autenticado) {
    return <PantallaContrasena onIngresado={() => setAutenticado(true)} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Layout raíz: sidebar + <Outlet /> con la página actual. El calendario
            del supervisor ya no es una ruta: se abre como drawer desde cualquier
            pantalla (contexto montado en Layout). */}
        <Route element={<Layout />}>
          <Route path="/" element={<Asignaciones />} />
          <Route path="/gantt" element={<Gantt />} />
          <Route path="/facturacion" element={<Facturacion />} />
          <Route path="/equipo" element={<Equipo />} />
          <Route path="/parametros" element={<Parametros />} />
          {/* Rutas desconocidas vuelven a Asignaciones. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
